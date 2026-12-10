import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";

type Request = { title: string; description: string; action?: string };
const ConfirmContext = createContext<(request: Request) => Promise<boolean>>(async () => false);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  const resolve = useRef<((value: boolean) => void) | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  function finish(value: boolean) {
    resolve.current?.(value);
    resolve.current = null;
    setRequest(null);
  }
  function confirm(request: Request) {
    resolve.current?.(false);
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRequest(request);
    return new Promise<boolean>((done) => {
      resolve.current = done;
    });
  }
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog
        open={!!request}
        onOpenChange={(open) => {
          if (!open) finish(false);
        }}
      >
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
          className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-lg"
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="break-words text-2xl">{request?.title}</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              {request?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => finish(false)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={() => finish(true)}
            >
              {request?.action ?? "Excluir permanentemente"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  return useContext(ConfirmContext);
}
