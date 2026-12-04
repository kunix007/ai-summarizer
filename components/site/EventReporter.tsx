"use client";

import { useEffect } from "react";
import { reportPageView } from "../../lib/report-event";

export function EventReporter() {
  useEffect(() => {
    const path = window.location.pathname.endsWith("/")
      ? window.location.pathname
      : `${window.location.pathname}/`;
    reportPageView(path);
  }, []);
  return null;
}
