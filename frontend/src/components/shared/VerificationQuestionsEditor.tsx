import { Plus, X, ShieldQuestion } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface Props {
  questions: string[];
  onChange: (questions: string[]) => void;
  max?: number;
}

/**
 * Lets the reporter define their own claim-verification questions (spec:
 * "Dynamic Verification Questions") instead of a fixed, generic set. These
 * are stored on the item and shown to whoever submits a claim on it.
 */
export function VerificationQuestionsEditor({ questions, onChange, max = 5 }: Props) {
  const update = (i: number, value: string) => onChange(questions.map((q, idx) => (idx === i ? value : q)));
  const add = () => questions.length < max && onChange([...questions, ""]);
  const remove = (i: number) => onChange(questions.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-1.5">
        <ShieldQuestion className="h-3.5 w-3.5" /> Verification questions (optional)
      </Label>
      <p className="text-xs text-muted-foreground">
        Add 1-{max} questions only the real owner would know the answer to. If left blank, we'll use generic ones.
      </p>
      {questions.map((q, i) => (
        <div key={i} className="flex gap-2">
          <Input
            value={q}
            placeholder={`Question ${i + 1}, e.g. "What sticker is on the laptop lid?"`}
            onChange={(e) => update(i, e.target.value)}
          />
          <Button type="button" variant="outline" size="icon" onClick={() => remove(i)} aria-label="Remove question">
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      {questions.length < max && (
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus className="h-3.5 w-3.5" /> Add question
        </Button>
      )}
    </div>
  );
}
