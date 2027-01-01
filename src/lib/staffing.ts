import { useEffect, useState } from "react";
import { db } from "@/lib/plans";

export type Staffing = { on: boolean; price: number };

/** null while loading, so staffing stays hidden until we know it is on. */
export function useStaffing() {
  const [value, setValue] = useState<Staffing | null>(null);
  useEffect(() => {
    void db.from("site_content").select("data").eq("key", "staffing").maybeSingle()
      .then(({ data }: any) => setValue({ on: !!data?.data?.on, price: Number(data?.data?.price) || 0 }));
  }, []);
  return value;
}
