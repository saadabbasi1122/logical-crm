import dayjs from "dayjs";
import { useEffect, useRef, useState } from "react";
import { DateRange, DateRangePicker } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import { ArrowRight, Calendar, Clock } from "lucide-react";

const DateRangeComp = (props) => {
  const {
    inputClassName,
    pickerClassName,
    onChange,
    dateRange,
    dateRangePicker,
    onPreviewChange,
    button,
    mainClass,
    value,
    format,
    startDate,
    endDate,
    showIcon = true,
  } = props;
  const [range, setRange] = useState([
    {
      startDate: startDate ? startDate : new Date(),
      endDate: endDate ? endDate : new Date(),
      key: "selection",
    },
  ]);
  useEffect(() => {
    if (value) {
      setRange(value);
    }
  }, [value]);

  useEffect(() => {
    if (startDate || endDate) {
      setRange([
        {
          startDate: startDate ? startDate : new Date(),
          endDate: endDate ? endDate : new Date(),
          key: "selection",
        },
      ]);
    }
  }, [startDate, endDate]);

  const [open, setOpen] = useState(false);

  const refOne = useRef(null);

  useEffect(() => {
    document.addEventListener("keydown", hideOnEscape, true);
    document.addEventListener("click", hideOnClickOutside, true);
  }, []);

  const hideOnEscape = (e) => {
    if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const hideOnClickOutside = (e) => {
    if (refOne.current && !refOne.current.contains(e.target)) {
      setOpen(false);
    }
  };

  return (
    <div className={`inline-block relative cursor-pointer w-full ${mainClass}`}>
      {button ? (
        <button
          className="flex flex-row inline-bock justify-center items-center py-1 px-2 whitespace-nowrap boxShadow-datePicker border border-[#d1dbe8d9] h-[40px] font-semibold text-base"
          type="button"
          onClick={() => setOpen(!open)}
        >
          {`${dayjs(range[0].startDate).format(format ? format : "MMM D YY")}`}
          <span className="flex items-center justify-center">
            <ArrowRight className="mx-1 text-base w-4 h-4" />
          </span>
          {`${dayjs(range[0].endDate).format(format ? format : "MMM D YY")}`}
          <span className="flex items-center justify-center">
            <Calendar
              className="mx-1 text-base text-[#a4b8d1] w-4 h-4"
            />
          </span>
          <span className="flex items-center justify-center">
            00:00
            <span className="flex items-center justify-center">
              <ArrowRight className="mx-1 text-base w-4 h-4" />
            </span>
            24:00
            <span className="flex items-center justify-center">
              <Clock className="mx-1 text-base text-[#a4b8d1] w-4 h-4" />
            </span>
          </span>
        </button>
      ) : (
        <div className="relative w-full">
          <div className="relative">
            <input
              value={`${dayjs(range[0].startDate).format(
                format ? format : "DD, MMM YYYY"
              )} - ${dayjs(range[0].endDate).format(
                format ? format : "DD, MMM YYYY"
              )}`}
              readOnly
              className={`${inputClassName} w-full cursor-pointer pr-10`}
              onClick={() => setOpen((open) => !open)}
            />
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <Calendar className="h-5 w-5 text-gray-400" />
            </div>
          </div>
          {open && (
            <div
              ref={refOne}
              className={`absolute z-10 mt-1 bg-white dark:bg-gray-800 shadow-lg rounded-md border border-gray-200 dark:border-gray-700 ${pickerClassName}`}
            >
              {dateRangePicker && (
                <DateRangePicker
                  onChange={(item) => {
                    const endDate = new Date(item.selection.endDate);
                    endDate.setHours(23, 59, 59, 59);
                    const formattedEndDate = endDate.toISOString().slice(0, 23) + "Z";

                    const startDate = new Date(item.selection.startDate);
                    startDate.setHours(0, 0, 0, 0);
                    const formattedStartDate =
                      startDate.toISOString().slice(0, 23) + "Z";
                    setRange([item.selection]);
                    onChange({
                      endDate: formattedEndDate,
                      startDate: formattedStartDate,
                    });
                  }}
                  editableDateInputs={true}
                  moveRangeOnFirstSelection={false}
                  ranges={range}
                  months={1}
                  direction="horizontal"
                  className={`left-1/2 absolute z-[999] border border-border-1 top-10 ${pickerClassName}`}
                  onPreviewChange={onPreviewChange}
                />
              )}
              {dateRange && (
                <DateRange
                  onChange={(item) => {
                    setRange([item.selection]);
                    onChange(item);
                  }}
                  editableDateInputs={true}
                  moveRangeOnFirstSelection={false}
                  ranges={range}
                  months={1}
                  direction="horizontal"
                  className={`left-1/2 absolute z-[999] border border-border-1 top-10 ${pickerClassName}`}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DateRangeComp;
