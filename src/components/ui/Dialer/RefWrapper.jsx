import React, { forwardRef } from "react";

const RefWrapper = forwardRef(({ children, ...props }, ref) => {
  return (
    <div ref={ref} {...props}>
      {children}
    </div>
  );
});

RefWrapper.displayName = "RefWrapper";

export default RefWrapper;
