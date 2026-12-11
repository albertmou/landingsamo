import {
  CalendarCheck,
  HeartHandshake,
  Megaphone,
  Package,
  ShoppingBag,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { ModuleKey } from "@/app/data/landing";

export const moduleIcons: Record<ModuleKey, LucideIcon> = {
  pedidos: ShoppingBag,
  caja: Wallet,
  inventario: Package,
  citas: CalendarCheck,
  marketing: Megaphone,
  clientes: HeartHandshake,
};
