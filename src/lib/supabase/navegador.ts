"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./config";
import type { Database } from "./tipos";

export const crearClienteNavegador = () => createBrowserClient<Database>(supabaseUrl, supabaseKey);
