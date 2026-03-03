import { useAuth } from "@/lib/auth";
import { Sun, Sunset, Moon, Sunrise } from "lucide-react";
import { motion } from "framer-motion";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 5) return { text: "Good night", icon: Moon };
  if (h < 12) return { text: "Good morning", icon: Sunrise };
  if (h < 17) return { text: "Good afternoon", icon: Sun };
  if (h < 21) return { text: "Good evening", icon: Sunset };
  return { text: "Good night", icon: Moon };
}

function getDateString() {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

interface Props {
  runwayMonths?: number | null;
}

export default function GreetingBanner({ runwayMonths }: Props = {}) {
  const { user } = useAuth();
  const { text, icon: Icon } = getGreeting();
  const name = user?.user_metadata?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "";

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary/10 via-chart-4/5 to-transparent border border-primary/10 p-5 mb-5"
    >
      {/* Decorative circles */}
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-primary/5 blur-2xl" />
      <div className="absolute -right-2 bottom-0 h-16 w-16 rounded-full bg-chart-4/5 blur-xl" />

      <div className="relative flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-chart-4 shadow-lg shadow-primary/20">
          <Icon className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-foreground">
            {text}{name ? `, ${name}` : ""} 👋
          </h1>
          <div className="flex items-center gap-3 mt-0.5">
            <p className="text-sm text-muted-foreground">{getDateString()}</p>
            {runwayMonths !== null && runwayMonths !== undefined && (
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                runwayMonths < 3 ? "bg-destructive/10 text-destructive" : runwayMonths < 6 ? "bg-warning/10 text-warning" : "bg-success/10 text-success"
              }`}>
                Runway: {runwayMonths} mo
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
