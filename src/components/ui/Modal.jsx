import { Fragment } from "react";
import { Dialog, Transition } from "@headlessui/react";
import {
  CircleChevronLeft,
  LoaderCircle,
  Save,
  X,
  AlertTriangle,
  XCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function Modal({
  title,
  pagination,
  showBackButtonLayout = false,
  open,
  cancelButtonRef,
  handleModal,
  isLoading,
  children,
  handleModalSubmit,
  className = "",
  modalType,
  modalFormStep = 1,
  setModalFormStep,
  HeaderButton,
  deleteButtonText,
  disabled = false,
  isUpdating = false,
  style,
  saveButtonText,
  onPageChange,
  onLimitChange,
  onClearLog,
  loadingLogContent = false,
  onBack,
  backButtonText = "Back",
  clearLogDisabled = false,
  errorMessage = null,
}) {
  const getModalIcon = () => {
    if (modalType === "delete") {
      return <AlertTriangle className="w-5 h-5 text-red-500" />;
    }
    return null;
  };

  const getButtonStyles = (variant) => {
    const baseClasses =
      "inline-flex items-center cursor-pointer justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed min-w-[100px]";

    switch (variant) {
      case "cancel":
        return `${baseClasses} bg-gray-100 hover:bg-gray-200 cursor-pointer text-gray-700 border border-gray-300 focus:ring-gray-500 shadow-sm dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 dark:border-gray-600`;
      case "delete":
        return `${baseClasses} bg-red-600 hover:bg-red-700 text-white border border-red-600 focus:ring-red-500 shadow-sm`;
      case "save":
        return `${baseClasses} bg-primary hover:bg-primary/90 text-white border border-primary focus:ring-primary shadow-sm`;
      default:
        return baseClasses;
    }
  };

  return (
    <Transition.Root show={!open} as={Fragment}>
      <Dialog
        as="div"
        className="relative z-50"
        initialFocus={cancelButtonRef}
        onClose={handleModal}
      >
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity" />
        </Transition.Child>

        <div className="fixed inset-0 z-10 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-6">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
              enterTo="opacity-100 translate-y-0 sm:scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 translate-y-0 sm:scale-100"
              leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            >
              <Dialog.Panel
                style={style}
                className={`relative transform rounded-2xl bg-white dark:bg-gray-800 text-left shadow-2xl ring-1 ring-black/5 dark:ring-white/10 transition-all my-4 w-full max-h-[90vh] flex flex-col ${className}`}
              >
                {/* Header */}
                {title && (
                  <div className="relative flex flex-col py-[20px] px-6 border-b border-gray-200 dark:border-gray-700 flex-shrink-0 rounded-t-2xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getModalIcon()}
                        <Dialog.Title
                          as="h3"
                          className="text-lg font-semibold text-gray-900 dark:text-white"
                        >
                          {title}
                        </Dialog.Title>
                      </div>

                      <div className="flex items-center gap-2">
                        {modalFormStep === 1 && HeaderButton && (
                          <HeaderButton />
                        )}

                        {modalFormStep > 1 && (
                          <button
                            type="button"
                            onClick={() => setModalFormStep(modalFormStep - 1)}
                            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            title="Go back"
                          >
                            <CircleChevronLeft className="w-5 h-5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleModal();
                            if (modalFormStep > 1) {
                              setModalFormStep(1);
                            }
                          }}
                          className="absolute top-[20px] right-6 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                          title="Close modal"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    {errorMessage && (
                      <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 rounded-md">
                        <p className="text-sm text-red-700 dark:text-red-300 font-medium">
                          {errorMessage}
                        </p>
                      </div>
                    )}
                  </div>
                )}
                {!title && errorMessage && (
                  <div className="px-6 pt-4">
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 rounded-md">
                      <p className="text-sm text-red-700 dark:text-red-300 font-medium">
                        {errorMessage}
                      </p>
                    </div>
                  </div>
                )}

                {/* Content */}
                <form
                  onSubmit={handleModalSubmit}
                  className="flex flex-col flex-1 overflow-hidden"
                  noValidate
                >
                  <div className="flex-1 overflow-y-auto p-6 text-gray-900 dark:text-gray-100">
                    {children}
                  </div>

                  {/* Footer */}
                  {modalType && (
                    <div className="flex-shrink-0 border-t border-gray-200 dark:border-gray-700 px-6 py-3 rounded-b-2xl bg-gray-50 dark:bg-gray-900/50">
                      {showBackButtonLayout ? (
                        <div className="flex flex-col gap-3">
                          {/* Pagination Controls - MUI DataGridPro Style - only show when pagination exists */}
                          {pagination && (
                            <div className="flex items-center justify-end gap-4  py-2">
                              {/* Records per page dropdown and count - matching MUI DataGridPro style */}
                              <div className="flex items-center gap-4">
                                <div className="">
                                  <span className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                    Records per page:
                                  </span>
                                  <select
                                    value={pagination.limit}
                                    onChange={(e) =>
                                      onLimitChange &&
                                      onLimitChange(Number(e.target.value))
                                    }
                                    className="pl-2 py-1.5 text-sm text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed appearance-none cursor-pointer outline-none focus:outline-none border-none focus:border-none"
                                    style={{
                                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                                      backgroundRepeat: "no-repeat",
                                      backgroundPosition: "right 16px center",
                                      paddingRight: "32px",
                                    }}
                                    disabled={loadingLogContent || isLoading}
                                    onFocus={(e) => e.target.blur()}
                                  >
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={75}>75</option>
                                    <option value={100}>100</option>
                                    <option value={250}>250</option>
                                    <option value={500}>500</option>
                                  </select>
                                </div>

                                <span className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                  {Math.min(
                                    (pagination.currentPage - 1) *
                                      pagination.limit +
                                      1,
                                    pagination.totalLines
                                  )}
                                  -
                                  {Math.min(
                                    pagination.currentPage * pagination.limit,
                                    pagination.totalLines
                                  )}{" "}
                                  of {pagination.totalLines}
                                </span>
                              </div>

                              {/* Navigation buttons - matching MUI DataGridPro style */}
                              <div className="flex items-center gap-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onPageChange &&
                                    onPageChange(pagination.currentPage - 1)
                                  }
                                  disabled={
                                    loadingLogContent ||
                                    isLoading ||
                                    pagination.currentPage === 1
                                  }
                                  className={`p-1.5 rounded-md transition-colors ${
                                    pagination.currentPage === 1 ||
                                    loadingLogContent ||
                                    isLoading
                                      ? "text-gray-300 dark:text-gray-600 cursor-not-allowed opacity-50"
                                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                  }`}
                                  title="Previous page"
                                  aria-label="Previous page"
                                >
                                  <ChevronLeft className="h-5 w-5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onPageChange &&
                                    onPageChange(pagination.currentPage + 1)
                                  }
                                  disabled={
                                    loadingLogContent ||
                                    isLoading ||
                                    pagination.currentPage >=
                                      pagination.totalPages
                                  }
                                  className={`p-1.5 rounded-md transition-colors ${
                                    pagination.currentPage >=
                                      pagination.totalPages ||
                                    loadingLogContent ||
                                    isLoading
                                      ? "text-gray-300 dark:text-gray-600 cursor-not-allowed opacity-50"
                                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                  }`}
                                  title="Next page"
                                  aria-label="Next page"
                                >
                                  <ChevronRight className="h-5 w-5" />
                                </button>
                              </div>
                            </div>
                          )}
                          {/* Action Buttons for non-view modals */}
                          {modalType !== "view" && (
                            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                              <button
                                type="button"
                                ref={cancelButtonRef}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleModal();
                                }}
                                className={getButtonStyles("cancel")}
                                disabled={isLoading}
                              >
                                Cancel
                              </button>

                              {modalType === "delete" ? (
                                <button
                                  type="submit"
                                  disabled={disabled || isLoading}
                                  className={getButtonStyles("delete")}
                                >
                                  {isLoading ? (
                                    <>
                                      <LoaderCircle className="w-4 h-4 animate-spin" />
                                      <span>Deleting...</span>
                                    </>
                                  ) : (
                                    <>
                                      <AlertTriangle className="w-4 h-4" />
                                      <span>
                                        {deleteButtonText || "Delete"}
                                      </span>
                                    </>
                                  )}
                                </button>
                              ) : (
                                <button
                                  type="submit"
                                  disabled={disabled || isLoading || isUpdating}
                                  className={getButtonStyles("save")}
                                  title={
                                    disabled
                                      ? "Please fill required fields"
                                      : undefined
                                  }
                                >
                                  {isLoading || isUpdating ? (
                                    <>
                                      <LoaderCircle className="w-4 h-4 animate-spin" />
                                      <span>
                                        {isUpdating
                                          ? "Updating..."
                                          : "Processing..."}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Save className="w-4 h-4" />
                                      <span>
                                        {saveButtonText || "Save & Update"}
                                      </span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          )}
                          {/* Close/Back Button for view modals */}
                          {modalType === "view" && (
                            <div className="flex justify-end pt-2 border-t border-gray-200 dark:border-gray-700">
                              {onBack ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onBack();
                                  }}
                                  disabled={isLoading}
                                  className={getButtonStyles("cancel")}
                                >
                                  <CircleChevronLeft className="w-4 h-4" />
                                  <span>{backButtonText}</span>
                                </button>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="submit"
                                    disabled={isLoading}
                                    className={getButtonStyles("cancel")}
                                  >
                                    <span>{saveButtonText || "Close"}</span>
                                  </button>
                                  {onClearLog && (
                                    <button
                                      type="button"
                                      onClick={onClearLog}
                                      disabled={clearLogDisabled || isLoading}
                                      className={getButtonStyles("delete")}
                                      title={
                                        clearLogDisabled
                                          ? "Clear Log File (only available when all entries are resolved)"
                                          : undefined
                                      }
                                    >
                                      <XCircle className="w-4 h-4" />
                                      Clear Log File
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                          <button
                            type="button"
                            ref={cancelButtonRef}
                            onClick={handleModal}
                            className={getButtonStyles("cancel")}
                            disabled={isLoading}
                          >
                            Cancel
                          </button>

                          {modalType === "delete" ? (
                            <button
                              type="submit"
                              disabled={disabled || isLoading}
                              className={getButtonStyles("delete")}
                            >
                              {isLoading ? (
                                <>
                                  <LoaderCircle className="w-4 h-4 animate-spin" />
                                  <span>Deleting...</span>
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="w-4 h-4" />
                                  <span>{deleteButtonText || "Delete"}</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <button
                              type="submit"
                              disabled={disabled || isLoading || isUpdating}
                              className={getButtonStyles("save")}
                              title={
                                disabled
                                  ? "Please fill required fields"
                                  : undefined
                              }
                            >
                              {isLoading || isUpdating ? (
                                <>
                                  <LoaderCircle className="w-4 h-4 animate-spin" />
                                  <span>
                                    {isUpdating
                                      ? "Updating..."
                                      : "Processing..."}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Save className="w-4 h-4" />
                                  <span>
                                    {saveButtonText || "Save & Update"}
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
}
