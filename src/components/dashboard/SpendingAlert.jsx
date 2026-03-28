import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle, XCircle } from "lucide-react";

const CONFIG = {
  danger: {
    icon: XCircle,
    className: "bg-red-500/10 border-red-500/20 text-red-500",
    iconClass: "text-red-500",
  },
  warning: {
    icon: AlertTriangle,
    className: "bg-yellow-500/10 border-yellow-500/20 text-yellow-600",
    iconClass: "text-yellow-500",
  },
  success: {
    icon: CheckCircle,
    className: "bg-green-500/10 border-green-500/20 text-green-600",
    iconClass: "text-green-500",
  },
};

export default function SpendingAlert({ alerts }) {
  return (
    <div className="space-y-3">
      {alerts.map((alert, i) => {
        const config = CONFIG[alert.severity] || CONFIG.warning;
        const Icon = config.icon;
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className={`flex items-start gap-3 rounded-2xl border p-4 ${config.className}`}
          >
            <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${config.iconClass}`} />
            <div>
              <p className="font-heading font-bold text-sm">{alert.title}</p>
              <p className="text-sm mt-0.5 opacity-80">{alert.message}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
