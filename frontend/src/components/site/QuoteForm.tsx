import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const API_URL =
  (import.meta.env as Record<string, string>)["VITE_API_URL"] ?? "http://localhost:3000";

const fields = [
  { id: "name", label: "Name", type: "text", required: true, placeholder: "Dr. A. Sharma" },
  { id: "company", label: "Company / Institution", type: "text", required: true, placeholder: "IIT Bombay" },
  { id: "email", label: "Email", type: "email", required: true, placeholder: "you@institute.edu" },
  { id: "phone", label: "Phone", type: "tel", required: true, placeholder: "+91 7303442030" },
  { id: "product", label: "Product Required", type: "text", required: true, placeholder: "Fetal Bovine Serum, 500 mL" },
  { id: "quantity", label: "Quantity", type: "text", required: false, placeholder: "10 bottles" },
] as const;

export function QuoteForm() {
  const [pending, setPending] = useState(false);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        setPending(true);
        try {
          const res = await fetch(`${API_URL}/enquiries`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: String(data.get("name") ?? ""),
              company: String(data.get("company") ?? ""),
              email: String(data.get("email") ?? ""),
              phone: String(data.get("phone") ?? ""),
              product: String(data.get("product") ?? ""),
              quantity: String(data.get("quantity") ?? ""),
              message: String(data.get("message") ?? ""),
            }),
          });

          const body = (await res.json().catch(() => ({}))) as { message?: string };
          if (!res.ok) {
            throw new Error(body.message || "Could not send your request. Please try again.");
          }

          form.reset();
          toast.success("Quote request received", {
            description: "Our team will respond with pricing and lead time within one business day.",
          });
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not send your request. Please try again.");
        } finally {
          setPending(false);
        }
      }}
      className="glass-card rounded-3xl p-6 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map((f) => (
          <div key={f.id} className="grid gap-2">
            <Label htmlFor={f.id}>{f.label}</Label>
            <Input
              id={f.id}
              name={f.id}
              type={f.type}
              required={f.required}
              placeholder={f.placeholder}
              className="h-11 rounded-xl bg-background"
            />
          </div>
        ))}
        <div className="grid gap-2 sm:col-span-2">
          <Label htmlFor="message">Message</Label>
          <Textarea
            id="message"
            name="message"
            rows={4}
            placeholder="Catalogue numbers, grade, packing size, delivery timeline…"
            className="rounded-xl bg-background"
          />
        </div>
      </div>
      <Button type="submit" variant="hero" size="xl" disabled={pending} className="mt-6 w-full sm:w-auto">
        {pending ? "Sending…" : "Request a Quote"}
      </Button>
      <p className="mt-3 text-xs text-muted-foreground">
        We reply to every enquiry within one business day with pricing, availability and lead time.
      </p>
    </form>
  );
}
