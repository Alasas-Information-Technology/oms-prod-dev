"use client";

import {
  useId,
  useState,
} from "react";

import {
  Check,
  ChevronsUpDown,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

export interface MasterSearchOption {
  id: string;
  label: string;
}

interface MasterSearchProps {
  label: string;
  value: string;
  options: MasterSearchOption[];
  onChange: (
    value: string,
  ) => void;
  disabled?: boolean;
}

export function MasterSearch({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: MasterSearchProps) {
  const id = useId();

  const [
    open,
    setOpen,
  ] = useState(false);

  const selected =
    options.find(
      (option) =>
        option.id === value,
    );

  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>
        {label}
      </Label>

      <Popover
        open={open}
        onOpenChange={
          setOpen
        }
      >
        <PopoverTrigger
          asChild
        >
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={
              open
            }
            aria-label={
              label
            }
            disabled={
              disabled
            }
            className="h-11 w-full min-w-0 justify-between bg-background text-left font-normal"
          >
            <span className="truncate">
              {selected?.label ??
                `Select ${label.toLowerCase()}`}
            </span>

            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          className="z-[100] w-[var(--radix-popover-trigger-width)] p-0"
          style={{
            maxHeight:
              "var(--radix-popover-content-available-height)",
          }}
        >
          <Command loop>
            <CommandInput
              aria-label={`Search ${label.toLowerCase()}`}
              placeholder={`Search ${label.toLowerCase()}...`}
            />

            <CommandList className="max-h-56 overscroll-contain">
              <CommandEmpty>
                No matching
                records.
              </CommandEmpty>

              <CommandGroup>
                {options.map(
                  (
                    option,
                  ) => (
                    <CommandItem
                      key={
                        option.id
                      }
                      value={
                        option.id
                      }
                      keywords={[
                        option.label,
                      ]}
                      onSelect={() => {
                        onChange(
                          option.id,
                        );

                        setOpen(
                          false,
                        );
                      }}
                    >
                      <Check
                        className={`size-4 shrink-0 ${
                          value ===
                          option.id
                            ? "opacity-100"
                            : "opacity-0"
                        }`}
                      />

                      <span className="whitespace-normal break-words">
                        {
                          option.label
                        }
                      </span>
                    </CommandItem>
                  ),
                )}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}