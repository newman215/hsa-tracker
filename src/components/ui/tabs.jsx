import React, { useState } from "react";

export function Tabs({ defaultValue, children }) {
  const [value, setValue] = useState(defaultValue);

  return React.Children.map(children, (child) =>
    React.cloneElement(child, { value, setValue })
  );
}

export function TabsList({ children, value, setValue }) {
  return React.Children.map(children, (child) =>
    React.cloneElement(child, { value, setValue })
  );
}

export function TabsTrigger({ value: tabValue, children, value, setValue }) {
  return (
    <button onClick={() => setValue(tabValue)}>
      {children}
    </button>
  );
}

export function TabsContent({ value: tabValue, children, value }) {
  return value === tabValue ? <div>{children}</div> : null;
}