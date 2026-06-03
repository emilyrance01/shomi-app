import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const token = authHeader.replace('Bearer ', '')
    const { data, error: authError } = await supabase.auth.getClaims(token)
    if (authError || !data?.claims) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { query } = await req.json()
    
    if (!query || query.length < 3) {
      return new Response(
        JSON.stringify({ suggestions: [] }), 
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const mapboxToken = Deno.env.get('MAPBOX_ACCESS_TOKEN')
    
    if (!mapboxToken) {
      return new Response(
        JSON.stringify({ error: 'Mapbox access token not configured' }), 
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Search for venues and establishments first, then fallback to all types
    const geocodeUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxToken}&limit=5&types=poi&proximity=115.857,-31.954&country=au`
    
    const response = await fetch(geocodeUrl)
    const geoData = await response.json()
    
    if (!geoData.features || geoData.features.length === 0) {
      // Fallback to search including places and addresses if no POIs found
      const fallbackUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxToken}&limit=5&types=poi,place,address&proximity=115.857,-31.954&country=au`
      
      const fallbackResponse = await fetch(fallbackUrl)
      const fallbackData = await fallbackResponse.json()
      
      if (!fallbackData.features || fallbackData.features.length === 0) {
        // Final fallback to global search
        const globalUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxToken}&limit=5&types=poi,place,address`
        
        const globalResponse = await fetch(globalUrl)
        const globalData = await globalResponse.json()
        
        if (!globalData.features || globalData.features.length === 0) {
          return new Response(
            JSON.stringify({ suggestions: [] }), 
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }
        
        const suggestions = globalData.features.map((feature: any) => ({
          place_name: feature.place_name,
          place_type: feature.place_type || [],
          relevance: feature.relevance || 1,
          coordinates: feature.geometry.coordinates
        }))

        return new Response(
          JSON.stringify({ suggestions }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      
      const suggestions = fallbackData.features.map((feature: any) => ({
        place_name: feature.place_name,
        place_type: feature.place_type || [],
        relevance: feature.relevance || 1,
        coordinates: feature.geometry.coordinates
      }))

      return new Response(
        JSON.stringify({ suggestions }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const suggestions = geoData.features.map((feature: any) => ({
      place_name: feature.place_name,
      place_type: feature.place_type || [],
      relevance: feature.relevance || 1,
      coordinates: feature.geometry.coordinates
    }))

    return new Response(
      JSON.stringify({ suggestions }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
