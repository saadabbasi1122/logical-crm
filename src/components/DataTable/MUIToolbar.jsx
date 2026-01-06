import {
  GridToolbarColumnsButton,
  GridToolbarContainer,
  GridToolbarDensitySelector,
  GridToolbarFilterButton,
} from "@mui/x-data-grid-pro";
import React from "react";
import { FaCheck, FaSearch, FaTrash } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import { Button } from "@mui/material";
import { FaPhoneSlash } from "react-icons/fa6";
function MUIToolbar({
  isHideColumnButton,
  isHideDensityButton,
  isHideFilterButton,
  isBulkUpdate,
  fieldsArray,
  showSelectAll,
  selectedItem,
  isSelectAll,
  setIsSelectAll,
  setSelectedData,
  handleBulkSave,
  onCancel,
  applyFilter,
  handleBulkDelete,
  unregisteredDid,
  paginationMode = "client",
  filterCount,
}) {
  const handleAction = () => {
    if (isSelectAll && showSelectAll) {
      setSelectedData([]);
      setIsSelectAll(!isSelectAll);
      onCancel();
    } else if (isSelectAll && showSelectAll) {
      setIsSelectAll(!isSelectAll);
    } else {
      setSelectedData([]);
    }
  };
  return (
    <GridToolbarContainer className="py-2">
      {showSelectAll && selectedItem ? (
        <span className="text-sm font-semibold bg-[#fcebc5] py-1 px-1.5">
          {`${isSelectAll ? "All " : ""}${selectedItem} items are selected `}
          <span
            className="text-blue-600 hover:underline cursor-pointer"
            onClick={handleAction}
          >
            {isSelectAll ? "Clear Selection?" : "Select All?"}
          </span>
        </span>
      ) : null}
      {!showSelectAll && selectedItem ? (
        <span className="text-sm font-semibold bg-[#fcebc5] py-1 px-1.5">
          {`${isSelectAll ? "All " : ""}${selectedItem} items are selected `}
          <span
            className="text-blue-600 hover:underline cursor-pointer"
            onClick={handleAction}
          >
            {"Clear Selection?"}
          </span>
        </span>
      ) : null}
      {!isHideColumnButton ? (
        <GridToolbarColumnsButton className="!text-[#042a42] btnSecondary" />
      ) : null}
      {!isHideDensityButton ? (
        <GridToolbarDensitySelector className="!text-[#042a42] btnSecondary" />
      ) : null}
      {!isHideFilterButton && paginationMode !== "client" ? (
        <GridToolbarFilterButton className="!text-[#042a42] btnSecondary" />
      ) : null}
      {!isHideFilterButton && paginationMode === "client" ? (
        <>
          <GridToolbarFilterButton
            className="!text-[#042a42] btnSecondary"
            componentsProps={{
              button: {
                disabled: true,
                style: { display: "none" },
              },
            }}
          />
          {filterCount > 0 && (
            <span className="ml-2 text-sm font-medium text-gray-600">
              {filterCount} active filters
            </span>
          )}
        </>
      ) : null}
      {applyFilter ? (
        <Button
          variant="text"
          onClick={applyFilter}
          startIcon={<FaSearch size={16} />}
          sx={{ fontSize: "0.8125rem" }}
          className="!text-[#042a42] btnSecondary"
        >
          Apply filter
        </Button>
      ) : null}
      {handleBulkDelete && selectedItem ? (
        <Button
          variant="text"
          onClick={handleBulkDelete}
          startIcon={<FaTrash size={16} />}
          sx={{ fontSize: "0.8125rem" }}
          className="!text-[#042a42] btnSecondary"
        >
          Delete Selected
        </Button>
      ) : null}
      {unregisteredDid ? (
        <Button
          variant="text"
          onClick={unregisteredDid}
          startIcon={<FaPhoneSlash className="h-5 w-5" />}
          sx={{ fontSize: "0.8125rem" }}
          className={"!text-[#042a42]"}
        >
          Unregister DID from service provider
        </Button>
      ) : null}
      {isBulkUpdate && selectedItem ? (
        <div className="flex flex-wrap items-center gap-2 relative w-full">
          <div className="ml-2 flex flex-wrap items-center gap-2 w-full">
            {fieldsArray?.length &&
              fieldsArray?.map((item, index) => {
                const {
                  placeholder,
                  onChange,
                  value,
                  name,
                  options,
                  valueProp,
                  labelProp,
                  isHidden,
                  isSelect,
                  isInput,
                  isMulti,
                  isCheckbox,
                  id,
                  label,
                  isCustomSelectGroup,
                } = item;
                return !isHidden ? (
                  <div
                    key={index}
                    className="flex items-center min-w-[150px] w-auto max-w-full"
                  >
                    {/*  {isSelect ? (
                      <CustomDropdown
                        placeholder={placeholder}
                        onChange={onChange}
                        value={value}
                        name={name}
                        options={options}
                        valueProp={valueProp}
                        labelProp={labelProp}
                      />
                    ) : isInput ? (
                      <div className="p-1 whitespace-nowrap font-medium text-center capitalize shadow-md dark:shadow-white/5 shadow-gray-300 rounded cursor-pointer text-menu flex items-center w-full">
                        <RttIcon
                          className="cursor-pointer mr-2"
                          size={18}
                          fontSize="small"
                        />
                        <input
                          className="border focus:ring-0 outline-none w-full p-0.5 min-w-[100px]"
                          value={value}
                          placeholder={placeholder || label}
                          name={name}
                          onChange={(e) => onChange(e)}
                        />
                      </div>
                    ) : isMulti ? (
                      <MultiSelect
                        placeholder={placeholder}
                        name={name}
                        options={options}
                        optionLabel={labelProp}
                        optionValue={valueProp}
                        filter
                        maxSelectedLabels={1}
                        value={value}
                        onChange={onChange}
                        className="h-[38px] mb-2 w-full rounded-[4px] focus:shadow-none border-[#e5e7eb] hover:border-[#ced4da]"
                      />
                    ) : isCheckbox ? (
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          id={id}
                          name={name}
                          checked={value}
                          onChange={onChange}
                          className="cursor-pointer form-checkbox h-5 w-5 text-primary-100 focus:ring-0"
                        />
                        <label htmlFor={id} className="ml-2 cursor-pointer">
                          {placeholder}
                        </label>
                      </div>
                    ) : isCustomSelectGroup ? (
                      <div className="flex">
                        <CustomSelectGroup
                          placeholder={placeholder}
                          onChange={onChange}
                          value={value}
                          name={name}
                          options={options}
                        />
                      </div>
                    ) : null} */}
                  </div>
                ) : null;
              })}
            <div className="flex space-x-1">
              <button
                className="bg-primary-100 text-white w-[25px] h-[25px] rounded-full flex justify-center items-center"
                onClick={handleBulkSave}
              >
                <FaCheck />
              </button>
              <button
                className="bg-menu text-white w-[25px] h-[25px] rounded-full flex justify-center items-center"
                onClick={onCancel}
              >
                <IoClose size={20} />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </GridToolbarContainer>
  );
}

export default MUIToolbar;
