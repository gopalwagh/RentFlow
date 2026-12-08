import { motion } from "framer-motion";

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "blue",
  index = 0,
}) {
  const colors = {
    blue: {
      bg: "bg-blue-50",
      text: "text-blue-600",
      accent: "bg-blue-600",
    },
    green: {
      bg: "bg-emerald-50",
      text: "text-emerald-600",
      accent: "bg-emerald-600",
    },
    orange: {
      bg: "bg-orange-50",
      text: "text-orange-600",
      accent: "bg-orange-500",
    },
    purple: {
      bg: "bg-purple-50",
      text: "text-purple-600",
      accent: "bg-purple-600",
    },
    red: {
      bg: "bg-red-50",
      text: "text-red-600",
      accent: "bg-red-500",
    },
  };

  const theme = colors[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: index * 0.1,
        ease: "easeOut",
      }}
      whileHover={{
        y: -5,
        transition: { duration: 0.2 },
      }}
      className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-xl hover:shadow-blue-100/60"
    >
      <div
        className={`absolute left-0 top-0 h-full w-1 ${theme.accent} opacity-0 transition-opacity group-hover:opacity-100`}
      />

      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-800">
            {value ?? "—"}
          </h3>

          <p className="mt-2 text-xs text-slate-400">
            {subtitle}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${theme.bg} ${theme.text}`}>
          <Icon size={23} />
        </div>
      </div>

      <div
        className={`absolute -bottom-8 -right-8 h-24 w-24 rounded-full ${theme.bg} opacity-40 transition-transform duration-500 group-hover:scale-150`}
      />
    </motion.div>
  );
}

export default StatCard;