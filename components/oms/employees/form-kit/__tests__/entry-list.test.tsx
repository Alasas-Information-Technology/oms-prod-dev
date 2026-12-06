// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConfirmProvider } from "@/hooks/use-confirm";
import { EntryList } from "../entry/EntryList";

describe("EntryList", () => {
  const mockFields = [
    { key: "name", label: "Name", type: "text" as const, required: true },
    { key: "relation", label: "Relation", type: "select" as const, options: ["Spouse", "Child"], required: true },
  ];

  it("shows unsaved entry guard when adding", () => {
    const onChange = vi.fn();
    const onUnsavedChange = vi.fn();
    render(
      <ConfirmProvider><EntryList
        sectionId="family"
        entries={[]}
        onChange={onChange}
        fields={mockFields}
        onUnsavedChange={onUnsavedChange}
      /></ConfirmProvider>
    );

    fireEvent.click(screen.getByText(/Add/));
    expect(screen.getByText(/Unsaved entry/)).toBeInTheDocument();
    expect(onUnsavedChange).toHaveBeenCalledWith(true);
  });

  it("supports undo for removed entries", async () => {
    const onChange = vi.fn();
    const entries = [{ id: "1", name: "John", relation: "Child" }];
    render(
      <ConfirmProvider><EntryList
        sectionId="family"
        entries={entries}
        onChange={onChange}
        fields={mockFields}
      /></ConfirmProvider>
    );

    fireEvent.click(screen.getByLabelText("Remove entry"));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "Remove entry" }));
    
    expect(screen.getByText(/Entry removed/)).toBeInTheDocument();
    expect(screen.getByText(/Undo/)).toBeInTheDocument();
  });

  it("supports duplicate functionality", () => {
    const onChange = vi.fn();
    const entries = [{ id: "1", name: "John", relation: "Child" }];
    render(
      <ConfirmProvider><EntryList
        sectionId="family"
        entries={entries}
        onChange={onChange}
        fields={mockFields}
      /></ConfirmProvider>
    );

    const duplicateBtn = screen.getByLabelText(/Duplicate/);
    fireEvent.click(duplicateBtn);
    
    expect(onChange).toHaveBeenCalled();
    const calledWith = onChange.mock.calls[0][0];
    expect(calledWith.length).toBe(2);
  });

  it("supports sponsorship reuse - name/relation/mobile/email reused", () => {
    const member = {
      id: "1",
      name: "Jane Doe",
      relation: "Spouse",
      mobile: "+971501234567",
      email: "jane@example.com",
      sponsored: "Yes",
    };
    const entries = [member];
    const onChange = vi.fn();
    
    render(
      <ConfirmProvider><EntryList
        sectionId="family"
        entries={entries}
        onChange={onChange}
        fields={mockFields}
      /></ConfirmProvider>
    );

    // The sponsorship panel should reuse the values
    expect(screen.getByDisplayValue("Jane Doe")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Spouse")).toBeInTheDocument();
    expect(screen.getByDisplayValue("+971501234567")).toBeInTheDocument();
    expect(screen.getByDisplayValue("jane@example.com")).toBeInTheDocument();
  });
});
