import { useRef, useState, useEffect } from "react";
import { useProfileGallery } from "@/hooks/useProfileGallery";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

import { ImagePlus, Loader2, Trash2, MoreVertical, Pencil, Archive, X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProfileGalleryProps {
  title?: string;
  boxed?: boolean;
  initialImportUrls?: string[];
}

export default function ProfileGallery({ title = "Gallery", boxed = true, initialImportUrls }: ProfileGalleryProps) {
  const { items, upload, updateCaption, remove, loading } = useProfileGallery();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [newCaption, setNewCaption] = useState("");
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const { toast } = useToast();

  const onChoose = () => fileRef.current?.click();

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setSelectedFile(file);
    setNewCaption("");
    
    // Create preview URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setIsUploadDialogOpen(true);
  };

  const handleUpload = async () => {
    if (!selectedFile || !newCaption.trim()) {
      toast({ title: 'Caption required', description: 'Please enter a caption to upload.', variant: 'destructive' });
      return;
    }
    
    try {
      setUploading(true);
      await upload(selectedFile, newCaption.trim());
      setIsUploadDialogOpen(false);
      setSelectedFile(null);
      setNewCaption("");
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      if (fileRef.current) fileRef.current.value = '';
      toast({ title: 'Success', description: 'Photo uploaded successfully!' });
    } finally {
      setUploading(false);
    }
  };

  const handleEditCaption = async (itemId: string) => {
    if (!editCaption.trim()) return;
    
    try {
      await updateCaption(itemId, editCaption.trim());
      setEditingItem(null);
      setEditCaption("");
      toast({ title: 'Success', description: 'Caption updated successfully!' });
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update caption.', variant: 'destructive' });
    }
  };

  const startEditing = (item: any) => {
    setEditingItem(item.id);
    setEditCaption(item.caption || "");
  };

  useEffect(() => {
    const run = async () => {
      if (!initialImportUrls || initialImportUrls.length === 0) return;
      if (typeof window !== 'undefined' && localStorage.getItem('gallery-auto-import-done') === '1') return;
      try {
        setUploading(true);
        for (const url of initialImportUrls) {
          try {
            const res = await fetch(url);
            const blob = await res.blob();
            const filename = url.split('/').pop() || `import-${Date.now()}.png`;
            const file = new File([blob], filename, { type: blob.type || 'image/png' });
            await upload(file);
          } catch (e) {
            console.warn('Failed to import image:', url, e);
          }
        }
        if (typeof window !== 'undefined') localStorage.setItem('gallery-auto-import-done', '1');
      } catch (e) {
        console.error('Auto import gallery images failed:', e);
      } finally {
        setUploading(false);
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getTileLayout = (i: number) => {
    // Creates a pleasing 2-col mosaic similar to the reference
    if (i % 6 === 0) return { colSpan: "col-span-2", aspect: "aspect-[16/9]" }; // full-width banner
    if (i % 6 === 3) return { colSpan: "", aspect: "aspect-[1/1]" }; // square
    if (i % 6 === 5) return { colSpan: "", aspect: "aspect-[3/2]" }; // slightly wider
    return { colSpan: "", aspect: "aspect-[4/3]" }; // default tile
  };
  return (
    boxed ? (
      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>{title}</CardTitle>
          <div className="flex items-center gap-2">
            <Input type="file" accept="image/*" className="hidden" ref={fileRef} onChange={onFileSelect} />
            <Button onClick={onChoose} disabled={uploading} aria-label="Upload image" size="sm" variant="outline" className="gap-2">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add Photo
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {items.map((it, idx) => {
              const { colSpan, aspect } = getTileLayout(idx);
              return (
                <div key={it.id} className={cn("group rounded-xl overflow-hidden border bg-card transition-all duration-200 hover:shadow-md", colSpan)}>
                  <div className={cn("relative", aspect)}>
                    <img src={it.image_url} alt={it.caption || "Profile gallery image"} loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-200 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon" variant="secondary" className="h-8 w-8 bg-background/80 backdrop-blur-sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="z-50">
                          <DropdownMenuItem onClick={() => startEditing(it)}>
                            <Pencil className="mr-2 h-4 w-4" /> Edit Caption
                          </DropdownMenuItem>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive">
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Photo</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete this photo? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => remove(it)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-sm text-muted-foreground line-clamp-2">{it.caption || 'No caption'}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {loading && <p className="text-sm text-muted-foreground">Loading gallery…</p>}
          {!loading && items.length === 0 && (
            <p className="text-sm text-muted-foreground">No photos yet. Be the first to add one!</p>
          )}

          {/* Upload Dialog */}
          <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add Photo to Gallery</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {previewUrl && (
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                    <img src={previewUrl} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="caption-boxed">Caption</Label>
                  <Textarea
                    id="caption-boxed"
                    placeholder="Write a caption for your photo..."
                    value={newCaption}
                    onChange={(e) => setNewCaption(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsUploadDialogOpen(false)} disabled={uploading}>
                    Cancel
                  </Button>
                  <Button onClick={handleUpload} disabled={uploading || !newCaption.trim()}>
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Upload Photo
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Edit Caption Dialog */}
          <Dialog open={!!editingItem} onOpenChange={() => setEditingItem(null)}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Edit Caption</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-caption-boxed">Caption</Label>
                  <Textarea
                    id="edit-caption-boxed"
                    placeholder="Write a caption..."
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setEditingItem(null)}>
                    Cancel
                  </Button>
                  <Button onClick={() => editingItem && handleEditCaption(editingItem)} disabled={!editCaption.trim()}>
                    Save Changes
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    ) : (
      <section>
        <div className="mb-3 flex items-center justify-between">
          {title ? <h3 className="text-lg font-semibold">{title}</h3> : <div />}
          <div className="flex items-center gap-2">
            <Input type="file" accept="image/*" className="hidden" ref={fileRef} onChange={onFileSelect} />
            <Button onClick={onChoose} disabled={uploading} aria-label="Upload image" size="icon" variant="outline">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-3 snap-x snap-mandatory scrollbar-none -mx-4 px-4" style={{ WebkitOverflowScrolling: 'touch' }}>
          {items.map((it) => (
            <div key={it.id} className="group flex-shrink-0 w-64 snap-start">
              {/* Post-style image */}
              <div className="relative aspect-square rounded-lg overflow-hidden bg-muted border">
                <img 
                  src={it.image_url} 
                  alt={it.caption || "Profile gallery image"} 
                  loading="lazy" 
                  className="absolute inset-0 w-full h-full object-cover" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" variant="secondary" className="h-8 w-8 bg-background/80 backdrop-blur-sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="z-50">
                      <DropdownMenuItem onClick={() => startEditing(it)}>
                        <Pencil className="mr-2 h-4 w-4" /> Edit Caption
                      </DropdownMenuItem>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Photo</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete this photo? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove(it)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              
              {/* Post-style caption */}
              <div className="mt-2 px-1">
                <p className="text-sm leading-relaxed line-clamp-3">
                  {it.caption || 'No caption'}
                </p>
              </div>
            </div>
          ))}
        </div>

        {loading && <p className="text-sm text-muted-foreground mt-3">Loading gallery…</p>}
        {!loading && items.length === 0 && (
          <p className="text-sm text-muted-foreground mt-3">No photos yet. Be the first to add one!</p>
        )}

        {/* Upload Dialog */}
        <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Photo to Gallery</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {previewUrl && (
                <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                  <img src={previewUrl} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="caption">Caption</Label>
                <Textarea
                  id="caption"
                  placeholder="Write a caption for your photo..."
                  value={newCaption}
                  onChange={(e) => setNewCaption(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsUploadDialogOpen(false)} disabled={uploading}>
                  Cancel
                </Button>
                <Button onClick={handleUpload} disabled={uploading || !newCaption.trim()}>
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Upload Photo
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Caption Dialog */}
        <Dialog open={!!editingItem} onOpenChange={() => setEditingItem(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Caption</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-caption">Caption</Label>
                <Textarea
                  id="edit-caption"
                  placeholder="Write a caption..."
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingItem(null)}>
                  Cancel
                </Button>
                <Button onClick={() => editingItem && handleEditCaption(editingItem)} disabled={!editCaption.trim()}>
                  Save Changes
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </section>
    )
  );
}
