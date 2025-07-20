import React, { createContext, useContext, useState, ReactNode, useCallback } from "react";
import { CheckCircle, XCircle, AlertTriangle, Info } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextProps {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextProps | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

const toastIcons = {
  success: <CheckCircle className="h-5 w-5 text-green-300 mr-2 shrink-0" />,
  error: <XCircle className="h-5 w-5 text-red-300 mr-2 shrink-0" />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-200 mr-2 shrink-0" />,
  info: <Info className="h-5 w-5 text-blue-200 mr-2 shrink-0" />,
};

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-6 left-1/2 z-50 flex flex-col items-center space-y-2 transform -translate-x-1/2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-center px-5 py-3 rounded-xl shadow-2xl min-w-[260px] max-w-[90vw] text-white text-base font-medium animate-toast-in bg-opacity-90 backdrop-blur-md transition-all
              ${toast.type === "success" ? "bg-green-600" : ""}
              ${toast.type === "error" ? "bg-red-600" : ""}
              ${toast.type === "warning" ? "bg-amber-600" : ""}
              ${toast.type === "info" ? "bg-blue-600" : ""}
            `}
            style={{ boxShadow: "0 8px 32px 0 rgba(31, 38, 135, 0.18)" }}
          >
            {toastIcons[toast.type]}
            <span className="truncate whitespace-pre-line text-white">{toast.message}</span>
          </div>
        ))}
      </div>
      <style jsx global>{`
        @keyframes toast-in {
          0% { opacity: 0; transform: translateY(-32px) scale(0.98); }
          60% { opacity: 1; transform: translateY(8px) scale(1.01); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-toast-in {
          animation: toast-in 0.45s cubic-bezier(0.23, 1, 0.32, 1);
        }
      `}</style>
    </ToastContext.Provider>
  );
};
