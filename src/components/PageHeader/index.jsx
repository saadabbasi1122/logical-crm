import React from "react";
import { FaPlus, FaEdit, FaFilter } from "react-icons/fa";
import { Download, RefreshCw, ArrowLeft } from "lucide-react";
function PageHeader(props) {
  const {
    onClick,
    buttonTitle = "Add New",
    addIcon,
    isAllowed = true,
    extraButton,
    extraButtonClick,
    additionalBtnTitle,
    additionalBtnAllow,
    additionalComponent,
    isHead,
    CustomComponent,
    className,
    CustomButtons,
    Icon,
    editIcon,
    iconClassName,
    title,
    exportButton,
    handleRefresh,
    showFilters,
    onFilterToggle,
    showRefresh = true,
  } = props;

  return (
    <div className="ml-0.5 !mt-4 sm:mt-0.5">
      {isHead === "No" ? null : (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-2 sm:px-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
            {title && (
              <h4 className="font-bold text-sm sm:text-base lg:text-xl text-gray-800 dark:text-white flex items-center gap-2 mb-0">
                {title}
              </h4>
            )}
          </div>

          <div className="flex flex-col md:flex-row gap-2 justify-left items-stretch md:items-center w-full md:w-auto">
            {CustomButtons && <CustomButtons />}
            {CustomComponent && <CustomComponent />}
            {isAllowed && (
              <button
                type="button"
                className="py-2 px-3 sm:py-1.5 sm:px-4 lg:py-2 lg:px-4 cursor-pointer text-xs sm:text-sm lg:text-base rounded-md bg-primary hover:bg-primary/90 text-white font-medium shadow-sm hover:shadow-md transition-all duration-200 flex items-center justify-center gap-2 h-[36px] sm:h-[32px] lg:h-[36px] w-full sm:w-auto"
                onClick={onClick}
              >
                {addIcon !== "No" &&
                  (addIcon === "back" ? (
                    <ArrowLeft className="w-4 h-4" />
                  ) : (
                    <FaPlus className="w-3 h-3 sm:w-4 sm:h-4" />
                  ))}
                <span className="truncate">{buttonTitle}</span>
              </button>
            )}
            {onFilterToggle && (
              <button
                type="button"
                className={`h-[36px] sm:h-[32px] lg:h-[36px] p-2 rounded-lg border w-full md:w-auto ${
                  showFilters
                    ? "bg-primary/10 text-primary border-primary/20"
                    : "text-gray-500 hover:text-primary border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:text-gray-400 dark:hover:text-primary dark:bg-gray-800 dark:hover:bg-gray-700"
                } transition-all duration-200 flex items-center justify-center`}
                onClick={onFilterToggle}
                title={
                  showFilters ? "Hide Custom Filters" : "Show Custom Filters"
                }
              >
                <FaFilter className="w-4 h-4" />
              </button>
            )}
            {exportButton?.enabled && (
              <button
                onClick={exportButton.onClick}
                className="flex-1 md:flex-none h-[36px] sm:h-[32px] lg:h-[36px] p-2 cursor-pointer text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-primary bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 flex items-center justify-center"
                title="Export data"
              >
                <Download className="w-4 h-4 sm:w-4 sm:h-4 lg:w-5 lg:h-5" />
              </button>
            )}
            {showRefresh && (
              <button
                onClick={handleRefresh}
                className="flex-1 md:flex-none h-[36px] sm:h-[32px] lg:h-[36px] p-2 cursor-pointer text-primary hover:text-primary dark:text-gray-400 dark:hover:text-primary bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 flex items-center justify-center"
                title="Refresh data"
              >
                <RefreshCw className="w-4 h-4 sm:w-4 sm:h-4 lg:w-5 lg:h-5" />
              </button>
            )}
            {extraButton && additionalBtnAllow && (
              <button
                type="button"
                className="py-2 px-3 sm:py-1.5 sm:px-3 bg-primary-100 border-primary-100 text-white flex items-center justify-center rounded h-[36px] sm:h-[32px] lg:h-[36px] w-full sm:w-auto gap-2"
                onClick={extraButtonClick}
              >
                {editIcon !== "No" &&
                  (Icon ? (
                    <Icon className={`${iconClassName} w-4 h-4`} />
                  ) : (
                    <FaEdit className="w-3 h-3 sm:w-4 sm:h-4" />
                  ))}
                <span className="truncate text-xs sm:text-sm">
                  {additionalBtnTitle}
                </span>
              </button>
            )}
            {additionalComponent}
          </div>
        </div>
      )}
    </div>
  );
}

export default PageHeader;
