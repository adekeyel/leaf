import { createContext, useContext } from "react";
import type { Block } from "@/lib/blocks";

/** Sections the admin added to a built-in page; shown below its original design. */
export const AddedSections = createContext<Block[]>([]);
export const useAddedSections = () => useContext(AddedSections);
