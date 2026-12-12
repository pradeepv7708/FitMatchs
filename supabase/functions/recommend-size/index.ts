// FitMatch Secure Server-Side Size Recommendation Function (Supabase Edge Function / Deno)
// Shares the same weighted comparison & ease-allowance contract as the frontend engine.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RecommendRequest {
  brandName?: string;
  brandId?: string;
  genderCategory: 'men' | 'women';
  categorySlug?: string;
  fitPreference?: 'slim' | 'regular' | 'relaxed' | 'oversized';
  profileId?: string;
}

const GARMENT_EASE_CM: Record<string, Record<string, number>> = {
  slim: { chest: 7.5, bust: 6.5, shoulder: 1.5, neck: 1.0, waist: 6.0 },
  regular: { chest: 11.5, bust: 10.0, shoulder: 2.2, neck: 1.5, waist: 9.0 },
  relaxed: { chest: 15.5, bust: 14.0, shoulder: 3.5, neck: 2.0, waist: 13.0 },
  oversized: { chest: 20.0, bust: 18.0, shoulder: 5.5, neck: 2.5, waist: 17.0 },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const authHeader = req.headers.get('Authorization') ?? '';

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as RecommendRequest;
    const fitPreference = body.fitPreference ?? 'regular';

    // 1. Fetch user's measurement profile & latest measurement under RLS
    const profileQuery = supabase
      .from('measurement_profiles')
      .select('*, body_measurements(*)')
      .eq('user_id', authData.user.id);

    const { data: profiles } = body.profileId
      ? await profileQuery.eq('id', body.profileId).limit(1)
      : await profileQuery.eq('gender_category', body.genderCategory).limit(1);

    const profile = profiles?.[0];
    const latestMeas = profile?.body_measurements?.sort(
      (a: { recorded_at: string }, b: { recorded_at: string }) =>
        new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
    )?.[0];

    if (!latestMeas) {
      return new Response(
        JSON.stringify({
          status: 'insufficient_data',
          recommendedSize: null,
          explanation: 'Not enough data to recommend a size — no saved body measurements found.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Fetch verified size chart ONLY (status = 'verified')
    const { data: brand } = body.brandId
      ? await supabase.from('brands').select('*').eq('id', body.brandId).single()
      : await supabase.from('brands').select('*').ilike('brand_name', body.brandName ?? '').single();

    if (!brand) {
      return new Response(
        JSON.stringify({
          status: 'insufficient_data',
          recommendedSize: null,
          explanation: 'Not enough data to recommend a size — brand not found.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: chart } = await supabase
      .from('size_charts')
      .select('*, size_chart_entries(*)')
      .eq('brand_id', brand.id)
      .eq('gender_category', body.genderCategory)
      .eq('status', 'verified')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!chart || !chart.size_chart_entries?.length) {
      return new Response(
        JSON.stringify({
          status: 'insufficient_data',
          recommendedSize: null,
          explanation: `Not enough data to recommend a size — ${brand.brand_name} lacks a verified size chart.`,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const primaryKey = body.genderCategory === 'men' ? 'chest' : 'bust';
    const userPrimary = latestMeas[primaryKey] as number | null;
    if (!userPrimary) {
      return new Response(
        JSON.stringify({
          status: 'insufficient_data',
          recommendedSize: null,
          explanation: `Not enough data to recommend a size — missing ${primaryKey} measurement.`,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Weighted scoring with body-vs-garment distinction
    let bestEntry = chart.size_chart_entries[0];
    let bestScore = -1;

    for (const entry of chart.size_chart_entries) {
      const ease = entry.measurement_type === 'garment' ? GARMENT_EASE_CM[fitPreference][primaryKey] : 0;
      const target = userPrimary + ease;
      const min = (body.genderCategory === 'men' ? entry.chest_min : entry.bust_min) ?? 0;
      const max = (body.genderCategory === 'men' ? entry.chest_max : entry.bust_max) ?? min;
      const mid = (min + max) / 2;
      const dist = Math.abs(target - mid);
      const score = Math.max(10, Math.min(98, Math.round(98 - dist * 5)));
      if (score > bestScore) {
        bestScore = score;
        bestEntry = entry;
      }
    }

    return new Response(
      JSON.stringify({
        status: 'recommended',
        brandName: brand.brand_name,
        recommendedSize: bestEntry.size_label,
        compatibilityScore: bestScore,
        sourceUrl: chart.source_url,
        verificationDate: chart.verification_date,
        explanation: `Size ${bestEntry.size_label} provides the closest match to ${brand.brand_name}'s verified chart.`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
