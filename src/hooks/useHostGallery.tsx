import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface HostGalleryItem {
  id: string;
  host_id: string;
  image_url: string;
  caption: string | null;
  image_type: 'venue' | 'event' | 'branding';
  created_at: string;
}

export function useHostGallery(hostId?: string) {
  const [items, setItems] = useState<HostGalleryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (hostId) {
      fetchItems();
    }
  }, [hostId]);

  const fetchItems = async () => {
    if (!hostId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('host_gallery')
        .select('*')
        .eq('host_id', hostId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems((data || []) as HostGalleryItem[]);
    } catch (error) {
      console.error('Error fetching host gallery:', error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const uploadImage = async (file: File, caption?: string, imageType: 'venue' | 'event' | 'branding' = 'venue') => {
    if (!hostId) throw new Error('Host ID required');
    
    const ext = file.name.split('.').pop();
    const path = `${hostId}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('event-images')
      .upload(path, file, { upsert: false });
    
    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage
      .from('event-images')
      .getPublicUrl(path);

    const { data, error } = await supabase
      .from('host_gallery')
      .insert({
        host_id: hostId,
        image_url: urlData.publicUrl,
        caption: caption || null,
        image_type: imageType
      })
      .select()
      .single();

    if (error) throw error;
    setItems(prev => [data as HostGalleryItem, ...prev]);
    return data;
  };

  const updateCaption = async (id: string, caption: string) => {
    const { error } = await supabase
      .from('host_gallery')
      .update({ caption })
      .eq('id', id);
    
    if (error) throw error;
    setItems(prev => prev.map(item => item.id === id ? { ...item, caption } : item));
  };

  const removeImage = async (item: HostGalleryItem) => {
    // Best-effort: delete storage object
    try {
      const parts = item.image_url.split('/');
      const idx = parts.findIndex(p => p === 'event-images');
      if (idx >= 0) {
        const path = parts.slice(idx + 1).join('/');
        await supabase.storage.from('event-images').remove([path]);
      }
    } catch (e) {
      console.warn('Failed removing storage object:', e);
    }

    const { error } = await supabase
      .from('host_gallery')
      .delete()
      .eq('id', item.id);
    
    if (error) throw error;
    setItems(prev => prev.filter(i => i.id !== item.id));
  };

  return { items, loading, uploadImage, updateCaption, removeImage, refetch: fetchItems };
}