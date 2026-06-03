Perfect! I've updated the map functionality to make it the default view for both dashboard and search. Here's what's been configured:

## ✅ Current Map Status

**Dashboard**: Now defaults to **Map view** (was previously List view)
**Search**: Already defaults to **Map view** 
**Integration**: Using Supabase Edge Function for secure token management

## 🗺️ Mapbox Token Setup Required

To enable the map functionality, you need to add your Mapbox public token to Supabase:

### Step 1: Get Your Mapbox Token
1. Go to [mapbox.com](https://mapbox.com) 
2. Create a free account or sign in
3. Navigate to your **Account → Tokens** section
4. Copy your **Default public token** (starts with `pk.eyJ1...`)

### Step 2: Add Token to Supabase
1. Go to your [Supabase Edge Function Secrets](https://supabase.com/dashboard/project/zcosocrefvwkquuyguhs/settings/functions)
2. Add a new secret:
   - **Name**: `MAPBOX_ACCESS_TOKEN`
   - **Value**: Your Mapbox public token

### Step 3: Verify Setup
Once added, the maps will automatically load with:
- **Interactive controls** (zoom, pan, rotate)
- **User location marker** (your current position)
- **Event markers** with category-based colors
- **Popups** showing event details
- **"Find Nearby" button** to locate events within 10km

## 🎯 Features Enabled

- **Default map view** on Dashboard and Search pages
- **Real-time event plotting** with location-based filtering
- **Category-colored markers** for easy event identification
- **Click-to-navigate** from map markers to event details
- **User location detection** and nearby event discovery
- **Responsive design** that works on all devices

The edge function is already configured and will securely serve your Mapbox token to the frontend without exposing it in the client code.

Would you like me to make any adjustments to the map functionality or help with any other features?