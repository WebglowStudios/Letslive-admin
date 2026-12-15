import type { DayActivityItem } from "@/components/ui/DayActivitiesInput";

export function normalizeDayActivityItems(items: (string | any)[] = []): DayActivityItem[] {
  return (items || [])
    .map((a: any) => {
      if (typeof a === "string") {
        const title = a.trim();
        return title ? { title, description: "", image: "", images: [] } : null;
      }
      const title = (a?.title || a?.name || "").trim();
      if (!title) return null;
      const img = a.image || (Array.isArray(a.images) && a.images[0]) || "";
      const imgs = Array.isArray(a.images) && a.images.length > 0 ? a.images : (img ? [img] : []);
      return {
        title,
        description: a.description || "",
        image: img,
        images: imgs,
      };
    })
    .filter(Boolean) as DayActivityItem[];
}

export function applyDayTemplateToDay<T extends Record<string, any>>(day: T, template: any): T {
  return {
    ...day,
    title: template?.title || "",
    description: template?.description || "",
    activities: normalizeDayActivityItems(template?.activities || []),
    recommendations: normalizeDayActivityItems(template?.recommendations || []),
    meals: template?.meals || [],
    accommodation: template?.accommodation || "",
    images: template?.images || [],
  };
}
