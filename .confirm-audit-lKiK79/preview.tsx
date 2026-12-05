
    import React, { useState } from "react";
    import { createRoot } from "react-dom/client";
    import { ConfirmProvider, useConfirm } from "@/hooks/use-confirm";
    import { Toaster } from "@/components/ui/sonner";
    import { Button } from "@/components/ui/button";
    import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
    import "@/app/globals.css";
    function Preview() {
      const confirm = useConfirm();
      const [confirmed, setConfirmed] = useState(false);
      return <main style={{display:"grid",minHeight:"100dvh",placeContent:"center",gap:"20px"}}>
        <h1>Confirmation preview</h1>
        <Dialog><DialogTrigger asChild><Button variant="outline">Open editor</Button></DialogTrigger>
          <DialogContent style={location.search ? { top: "calc(100% - 92px)" } : undefined}><DialogTitle>Edit record</DialogTitle>
            <DialogDescription>Review the record before making changes.</DialogDescription>
            <Button variant="outline" onClick={confirm({
              title: "Discard changes?", description: "Your unsaved edits will be lost.",
              confirmLabel: "Discard changes", cancelLabel: "Keep editing", variant: "destructive", successMessage: "Draft discarded successfully.",
            }, () => setConfirmed(true))}>Discard draft</Button>
            {confirmed && <p role="status">Draft discarded</p>}
          </DialogContent>
        </Dialog>
      </main>;
    }
    createRoot(document.getElementById("root")!).render(<ConfirmProvider><Preview /><Toaster /></ConfirmProvider>);
  