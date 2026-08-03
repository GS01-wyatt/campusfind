import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VerificationQuestionsEditor } from "@/components/shared/VerificationQuestionsEditor";

describe("VerificationQuestionsEditor", () => {
  it("renders one input per existing question", () => {
    render(<VerificationQuestionsEditor questions={["Q1", "Q2"]} onChange={vi.fn()} />);
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
  });

  it("adds a new blank question when 'Add question' is clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<VerificationQuestionsEditor questions={["Q1"]} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: /add question/i }));
    expect(onChange).toHaveBeenCalledWith(["Q1", ""]);
  });

  it("removes a question when its remove button is clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<VerificationQuestionsEditor questions={["Q1", "Q2"]} onChange={onChange} />);
    const removeButtons = screen.getAllByRole("button", { name: /remove question/i });
    await user.click(removeButtons[0]);
    expect(onChange).toHaveBeenCalledWith(["Q2"]);
  });

  it("stops offering 'Add question' once the max is reached", () => {
    render(<VerificationQuestionsEditor questions={["Q1", "Q2"]} onChange={vi.fn()} max={2} />);
    expect(screen.queryByRole("button", { name: /add question/i })).not.toBeInTheDocument();
  });
});
