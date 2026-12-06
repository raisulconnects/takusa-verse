"use client";

import { createContext, useContext, useState } from "react";

/** @type {import("react").Context<{ refresherCount: number; triggerRefreseh: () => void } | null>} */
const FeedContext = createContext(null);

export function FeedContextProvider({ children }) {
  const [refresherCount, setRefresherCount] = useState(0);

  const triggerRefreseh = () => {
    setRefresherCount((prev) => prev + 1);
  };

  return (
    <FeedContext.Provider value={{ refresherCount, triggerRefreseh }}>
      {children}
    </FeedContext.Provider>
  );
}

export function useFeedProvider() {
  return useContext(FeedContext);
}
