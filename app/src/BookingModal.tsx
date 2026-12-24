import { Icon } from "./Icons";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

export function BookingModal({
  children,
  error,
  onClose,
}: {
  children: ReactNode;
  error: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    const overflow = document.body.style.overflow;
    const opener = document.activeElement;
    element.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="booking-modal"
      aria-label="Agendar horário"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="modal-bar">
        <button type="button" className="modal-back" onClick={onClose}>
          <Icon name="left" /> Voltar
        </button>
        <span>ESTÚDIO CARVEN</span>
        <button
          type="button"
          autoFocus
          className="modal-close"
          aria-label="Fechar agendamento"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="modal-scroll">
        {error && (
          <div className="global-error" role="alert">
            {error}
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
}
