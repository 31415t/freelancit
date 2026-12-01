"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";

export const Tabs = TabsPrimitive.Root;
export function TabsList({
  className = "",
  ...props
}: TabsPrimitive.TabsListProps) {
  return (
    <TabsPrimitive.List
      className={`flex min-h-11 border-b border-border ${className}`}
      {...props}
    />
  );
}

export function TabsTrigger({
  className = "",
  ...props
}: TabsPrimitive.TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      className={`min-h-11 border-b-2 border-transparent px-4 text-sm text-muted data-[state=active]:border-accent data-[state=active]:text-foreground ${className}`}
      {...props}
    />
  );
}

export function TabsContent({
  className = "",
  ...props
}: TabsPrimitive.TabsContentProps) {
  return (
    <TabsPrimitive.Content
      className={`pt-4 focus-visible:outline-none ${className}`}
      {...props}
    />
  );
}
