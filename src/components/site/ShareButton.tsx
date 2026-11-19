import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Shares the current page with the phone's share sheet, or copies the link. */
export function ShareButton({ title, text, className }: { title: string; text?: string; className?: string }) {
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share(text ? { title, text, url } : { title, url });
      } catch {
        /* visitor closed the share sheet */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }
  return (
    <Button type="button" variant="glass" onClick={share} className={className}>
      <Share2 /> Partilhar
    </Button>
  );
}
