import React from 'react';
import { Tooltip as MuiTooltip, styled } from '@mui/material';

const StyledTooltip = styled(MuiTooltip)(({ theme }) => ({
  '& .MuiTooltip-tooltip': {
    backgroundColor: theme.palette.background.paper,
    color: theme.palette.text.primary,
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    fontSize: '0.875rem',
    padding: '12px 16px',
    borderRadius: '4px',
    border: '1px solid rgba(0,0,0,0.05)',
  },
  '& .MuiTooltip-arrow': {
    color: theme.palette.background.paper,
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
}));

export const Tooltip = ({ content, children, position = 'top', className = '' }) => {
  const placement = position === 'top' ? 'top' :
                   position === 'bottom' ? 'bottom' :
                   position === 'left' ? 'left' :
                   position === 'right' ? 'right' : 'top';

  return (
    <StyledTooltip
      title={content}
      placement={placement}
      arrow
      classes={{ tooltip: className }}
    >
      {children}
    </StyledTooltip>
  );
};

export default Tooltip;
