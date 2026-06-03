import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface GalleryItem {
  id: string;
  user_id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
}

export function useProfileGallery() {
  const { user } = useAuth();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    void fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const fetchItems = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("profile_gallery")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      setItems((data || []) as GalleryItem[]);
    } catch (e) {
      console.error("Error fetching gallery:", e);
    } finally {
      setLoading(false);
    }
  };

  const upload = async (file: File, caption?: string) => {
    if (!user) throw new Error("Not authenticated");
    const ext = file.name.split(".").pop();
    const path = `${user.id}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("profile-gallery")
      .upload(path, file, { upsert: false });
    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage
      .from("profile-gallery")
      .getPublicUrl(path);

    const { data, error } = await supabase
      .from("profile_gallery")
      .insert({ user_id: user.id, image_url: urlData.publicUrl, caption: caption || null })
      .select()
      .single();

    if (error) throw error;
    setItems((prev) => [data as GalleryItem, ...prev]);
  };

  const updateCaption = async (id: string, caption: string) => {
    const { error } = await supabase
      .from("profile_gallery")
      .update({ caption })
      .eq("id", id);
    if (error) throw error;
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, caption } : it)));
  };

  const remove = async (item: GalleryItem) => {
    if (!user) return;
    // Best-effort: delete storage object if path contains user id
    try {
      const parts = item.image_url.split("/");
      const idx = parts.findIndex((p) => p === "profile-gallery");
      if (idx >= 0) {
        const path = parts.slice(idx + 1).join("/");
        await supabase.storage.from("profile-gallery").remove([path]);
      }
    } catch (e) {
      console.warn("Failed removing storage object:", e);
    }

    const { error } = await supabase
      .from("profile_gallery")
      .delete()
      .eq("id", item.id);
    if (error) throw error;
    setItems((prev) => prev.filter((it) => it.id !== item.id));
  };

  return { items, loading, fetchItems, upload, updateCaption, remove };
}
