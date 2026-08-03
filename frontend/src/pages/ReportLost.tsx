import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { CATEGORIES, BUILDINGS } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ImageUploader } from "@/components/shared/ImageUploader";
import { VerificationQuestionsEditor } from "@/components/shared/VerificationQuestionsEditor";
import { compressImage } from "@/lib/imageCompression";
import { useAuth } from "@/context/AuthContext";

const schema = z.object({
  title: z.string().min(3, "Title is required"),
  description: z.string().min(10, "Please add more detail (10+ characters)"),
  category: z.string().min(1, "Select a category"),
  brand: z.string().optional(),
  color: z.string().optional(),
  dateLost: z.string().min(1, "Date is required"),
  lastSeenLocation: z.string().min(1, "Location is required"),
  building: z.string().optional(),
  reward: z.string().optional(),
  contactNumber: z.string().min(7, "Enter a valid phone number"),
  contactEmail: z.string().email("Enter a valid email"),
});
type FormData = z.infer<typeof schema>;

export default function ReportLost() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [images, setImages] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [questions, setQuestions] = useState<string[]>([]);

  const { register, control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { contactEmail: user?.email, contactNumber: user?.phone || "" },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([k, v]) => v && formData.append(k, v));

      setCompressing(true);
      const compressed = await Promise.all(images.map((f) => compressImage(f)));
      setCompressing(false);
      compressed.forEach((f) => formData.append("images", f));

      const cleanQuestions = questions.map((q) => q.trim()).filter(Boolean);
      if (cleanQuestions.length) formData.append("verificationQuestions", JSON.stringify(cleanQuestions));

      await api.post("/items/lost", formData, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Lost item reported! We'll notify you of any matches.");
      navigate("/browse/lost");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold">Report a lost item</h1>
        <p className="mt-1 text-muted-foreground">Add as much detail as possible to improve match accuracy.</p>
      </motion.div>

      <Card className="glass mt-6">
        <CardHeader><CardTitle>Item details</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input placeholder="e.g. Black Wildcraft Backpack" {...register("title")} />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea rows={4} placeholder="Describe distinguishing features, contents, etc." {...register("description")} />
              {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                />
                {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Brand</Label>
                <Input placeholder="Optional" {...register("brand")} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Color</Label>
                <Input placeholder="Optional" {...register("color")} />
              </div>
              <div className="space-y-1.5">
                <Label>Date lost</Label>
                <Input type="date" {...register("dateLost")} />
                {errors.dateLost && <p className="text-xs text-destructive">{errors.dateLost.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Last seen location</Label>
                <Input placeholder="e.g. Near library entrance" {...register("lastSeenLocation")} />
                {errors.lastSeenLocation && <p className="text-xs text-destructive">{errors.lastSeenLocation.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Building</Label>
                <Controller
                  control={control}
                  name="building"
                  render={({ field }) => (
                    <Select onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue placeholder="Select building" /></SelectTrigger>
                      <SelectContent>{BUILDINGS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Photos</Label>
              <ImageUploader files={images} onChange={setImages} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Reward (optional)</Label>
                <Input type="number" placeholder="₹0" {...register("reward")} />
              </div>
              <div className="space-y-1.5">
                <Label>Contact number</Label>
                <Input placeholder="9876543210" {...register("contactNumber")} />
                {errors.contactNumber && <p className="text-xs text-destructive">{errors.contactNumber.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Contact email</Label>
              <Input type="email" {...register("contactEmail")} />
              {errors.contactEmail && <p className="text-xs text-destructive">{errors.contactEmail.message}</p>}
            </div>

            <VerificationQuestionsEditor questions={questions} onChange={setQuestions} />

            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />} {compressing ? "Compressing photos..." : "Submit lost item report"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
