import React, { useState, useMemo, useCallback } from "react";
import {
  Upload,
  Search,
  Filter,
  BarChart3,
  Download,
  X,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  PieChart,
  Grid3x3,
  MessageSquare,
  Send,
  Loader2,
} from "lucide-react";
import * as XLSX from "xlsx";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart as RePieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#06b6d4",
  "#f97316",
  "#14b8a6",
];

export default function RMGAnalytics() {
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([]);
  const [filters, setFilters] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [selectedColumns, setSelectedColumns] = useState(new Set());
  const [view, setView] = useState("table"); // table, chart, chat
  const [chartType, setChartType] = useState("bar");
  const [chartConfig, setChartConfig] = useState({
    xAxis: "",
    yAxis: "",
    groupBy: "",
  });

  // AI Chat state
  const [geminiKey, setGeminiKey] = useState("");
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [userInput, setUserInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const askGemini = async (question) => {
    if (!geminiKey) {
      setShowKeyInput(true);
      setChatMessages((prev) => [
        ...prev,
        { type: "user", text: question },
        { type: "ai", text: "Please enter your Google Gemini API key first." },
      ]);
      return;
    }

    setIsLoading(true);
    setChatMessages((prev) => [...prev, { type: "user", text: question }]);

    try {
      // Clean data for sending (remove internal columns starting with _)
      const cleanData = filteredAndSortedData.map((row) => {
        const cleanRow = {};
        Object.keys(row).forEach((key) => {
          if (!key.startsWith("_")) {
            cleanRow[key] = row[key];
          }
        });
        return cleanRow;
      });

      // Send all data if under 1000 rows, otherwise send up to 1000
      const maxRows = 1000;
      const dataToSend =
        cleanData.length <= maxRows ? cleanData : cleanData.slice(0, maxRows);
      const isFullData = cleanData.length <= maxRows;

      // Build comprehensive data statistics for the AI
      const columnStats = {};
      columns.forEach((col) => {
        if (col.startsWith("_")) return; // Skip internal columns

        const values = data
          .map((row) => row[col])
          .filter((v) => v !== "" && v !== null && v !== undefined);
        const uniqueValues = [...new Set(values)];

        // Count occurrences of each unique value
        const valueCounts = {};
        values.forEach((v) => {
          const key = String(v);
          valueCounts[key] = (valueCounts[key] || 0) + 1;
        });

        // Sort by count and take top 30 for categorical data
        const sortedCounts = Object.entries(valueCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 30);

        columnStats[col] = {
          totalNonEmpty: values.length,
          uniqueCount: uniqueValues.length,
          allValues: sortedCounts.map(([value, count]) => ({ value, count })),
        };

        // Add numeric stats if applicable
        const numericValues = values
          .map((v) => parseFloat(v))
          .filter((v) => !isNaN(v));
        if (numericValues.length > 0) {
          columnStats[col].numericStats = {
            min: Math.min(...numericValues),
            max: Math.max(...numericValues),
            sum: numericValues.reduce((a, b) => a + b, 0),
            average:
              numericValues.reduce((a, b) => a + b, 0) / numericValues.length,
          };
        }
      });

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are a data analyst assistant for a Resource Management Group. You have access to the COMPLETE dataset.

## Dataset Overview
- **Total Records:** ${data.length}
- **Currently Filtered Records:** ${filteredAndSortedData.length}
- **Data Provided:** ${
                      isFullData
                        ? "ALL " +
                          dataToSend.length +
                          " rows (complete dataset)"
                        : dataToSend.length + " rows out of " + cleanData.length
                    }
- **Columns:** ${columns.filter((c) => !c.startsWith("_")).join(", ")}

## Column Statistics (COMPLETE - counts from all ${data.length} records)
${JSON.stringify(columnStats, null, 2)}

## Complete Dataset (${dataToSend.length} rows)
${JSON.stringify(dataToSend, null, 2)}

## User Question
${question}

## Instructions
- You have the COMPLETE dataset above - analyze it directly to answer questions
- Count, filter, and calculate from the actual data provided
- Present results in markdown tables when appropriate
- Give exact numbers, not approximations
- If asked about specific employees, search the data
- For aggregations, you can compute them from the data above`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 4000,
            },
          }),
        }
      );

      const responseData = await response.json();
      const aiResponse =
        responseData.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Sorry, I could not process that request.";

      setChatMessages((prev) => [...prev, { type: "ai", text: aiResponse }]);
    } catch (error) {
      setChatMessages((prev) => [
        ...prev,
        {
          type: "ai",
          text: "Error connecting to Gemini. Please check your API key and try again.",
        },
      ]);
    }

    setIsLoading(false);
  };

  const handleFileUpload = useCallback(async (e) => {
    const files = Array.from(e.target.files);
    let allData = [];
    let allColumns = new Set();

    for (const file of files) {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer);

      workbook.SheetNames.forEach((sheetName) => {
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

        const dataWithSource = jsonData.map((row) => ({
          ...row,
          _source: `${file.name} - ${sheetName}`,
        }));

        allData = [...allData, ...dataWithSource];

        Object.keys(jsonData[0] || {}).forEach((col) => allColumns.add(col));
      });
    }

    allColumns.add("_source");
    const columnsArray = Array.from(allColumns);

    setData(allData);
    setColumns(columnsArray);
    setSelectedColumns(new Set(columnsArray));
    setFilters({});
    setSearchTerm("");
  }, []);

  const filteredAndSortedData = useMemo(() => {
    let result = [...data];

    // Apply filters
    Object.entries(filters).forEach(([column, filterValue]) => {
      if (filterValue) {
        result = result.filter((row) => {
          const value = String(row[column] || "").toLowerCase();
          return value.includes(filterValue.toLowerCase());
        });
      }
    });

    // Apply global search
    if (searchTerm) {
      result = result.filter((row) =>
        columns.some((col) =>
          String(row[col] || "")
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
        )
      );
    }

    // Apply sorting
    if (sortConfig.key) {
      result.sort((a, b) => {
        const aVal = a[sortConfig.key];
        const bVal = b[sortConfig.key];

        // Handle numbers
        const aNum = parseFloat(aVal);
        const bNum = parseFloat(bVal);
        if (!isNaN(aNum) && !isNaN(bNum)) {
          return sortConfig.direction === "asc" ? aNum - bNum : bNum - aNum;
        }

        // Handle strings
        const aStr = String(aVal || "");
        const bStr = String(bVal || "");
        return sortConfig.direction === "asc"
          ? aStr.localeCompare(bStr)
          : bStr.localeCompare(aStr);
      });
    }

    return result;
  }, [data, filters, searchTerm, sortConfig, columns]);

  const handleSort = (column) => {
    setSortConfig((prev) => ({
      key: column,
      direction:
        prev.key === column && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const handleFilterChange = (column, value) => {
    setFilters((prev) => ({ ...prev, [column]: value }));
  };

  const clearFilters = () => {
    setFilters({});
    setSearchTerm("");
  };

  const toggleColumn = (column) => {
    setSelectedColumns((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(column)) {
        newSet.delete(column);
      } else {
        newSet.add(column);
      }
      return newSet;
    });
  };

  const getChartData = useMemo(() => {
    if (!chartConfig.xAxis || !chartConfig.yAxis) return [];

    const grouped = {};

    filteredAndSortedData.forEach((row) => {
      const xVal = String(row[chartConfig.xAxis] || "N/A");
      const yVal = parseFloat(row[chartConfig.yAxis]) || 0;

      if (chartConfig.groupBy) {
        const groupVal = String(row[chartConfig.groupBy] || "N/A");
        if (!grouped[xVal]) grouped[xVal] = {};
        grouped[xVal][groupVal] = (grouped[xVal][groupVal] || 0) + yVal;
      } else {
        grouped[xVal] = (grouped[xVal] || 0) + yVal;
      }
    });

    if (chartConfig.groupBy) {
      return Object.entries(grouped).map(([key, values]) => ({
        name: key,
        ...values,
      }));
    }

    return Object.entries(grouped).map(([key, value]) => ({
      name: key,
      value: value,
    }));
  }, [filteredAndSortedData, chartConfig]);

  const exportToExcel = () => {
    const visibleData = filteredAndSortedData.map((row) => {
      const newRow = {};
      Array.from(selectedColumns).forEach((col) => {
        newRow[col] = row[col];
      });
      return newRow;
    });

    const ws = XLSX.utils.json_to_sheet(visibleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Filtered Data");
    XLSX.writeFile(wb, "rmg_export.xlsx");
  };

  const numericColumns = useMemo(() => {
    return columns.filter((col) => {
      const sample = data.slice(0, 100).map((row) => row[col]);
      return sample.some((val) => !isNaN(parseFloat(val)));
    });
  }, [columns, data]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800">
                  RMG Analytics
                </h1>
                <p className="text-sm text-slate-500">
                  Resource Management Intelligence
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {data.length > 0 && (
                <>
                  <button
                    onClick={() => setView("table")}
                    className={`px-4 py-2 rounded-lg transition flex items-center gap-2 font-medium ${
                      view === "table"
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    <Grid3x3 className="w-4 h-4" />
                    Table
                  </button>
                  <button
                    onClick={() => setView("chart")}
                    className={`px-4 py-2 rounded-lg transition flex items-center gap-2 font-medium ${
                      view === "chart"
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    Charts
                  </button>
                  <button
                    onClick={() => setView("chat")}
                    className={`px-4 py-2 rounded-lg transition flex items-center gap-2 font-medium ${
                      view === "chat"
                        ? "bg-purple-600 text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    <MessageSquare className="w-4 h-4" />
                    AI Chat
                  </button>
                  <button
                    onClick={exportToExcel}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition flex items-center gap-2 font-medium"
                  >
                    <Download className="w-4 h-4" />
                    Export
                  </button>
                </>
              )}
              <label className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg cursor-pointer transition flex items-center gap-2 font-medium shadow-md">
                <Upload className="w-4 h-4" />
                Upload Files
                <input
                  type="file"
                  multiple
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex items-center justify-center h-[calc(100vh-100px)]">
          <div className="text-center">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Upload className="w-12 h-12 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-700 mb-2">
              Upload Your Data
            </h2>
            <p className="text-slate-500 mb-6">
              Upload multiple Excel files to get started with analysis
            </p>
            <label className="inline-flex px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg cursor-pointer transition font-medium shadow-lg">
              <Upload className="w-5 h-5 mr-2" />
              Choose Files
              <input
                type="file"
                multiple
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
      ) : (
        <div className="max-w-[1800px] mx-auto px-6 py-6">
          {/* Stats Bar */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
              <div className="text-sm text-slate-500 mb-1">Total Records</div>
              <div className="text-2xl font-bold text-slate-800">
                {data.length.toLocaleString()}
              </div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
              <div className="text-sm text-slate-500 mb-1">
                Filtered Records
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {filteredAndSortedData.length.toLocaleString()}
              </div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
              <div className="text-sm text-slate-500 mb-1">Total Columns</div>
              <div className="text-2xl font-bold text-purple-600">
                {columns.length}
              </div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
              <div className="text-sm text-slate-500 mb-1">Active Filters</div>
              <div className="text-2xl font-bold text-green-600">
                {Object.values(filters).filter((v) => v).length +
                  (searchTerm ? 1 : 0)}
              </div>
            </div>
          </div>

          {/* Search and Filter Bar */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search across all fields..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              {(Object.values(filters).some((v) => v) || searchTerm) && (
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition flex items-center gap-2 font-medium"
                >
                  <X className="w-4 h-4" />
                  Clear All
                </button>
              )}
            </div>
          </div>

          {view === "table" ? (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      {Array.from(selectedColumns).map((column) => (
                        <th key={column} className="px-4 py-3 text-left">
                          <div className="flex flex-col gap-2">
                            <button
                              onClick={() => handleSort(column)}
                              className="flex items-center gap-2 font-semibold text-slate-700 hover:text-blue-600 transition"
                            >
                              {column}
                              {sortConfig.key === column &&
                                (sortConfig.direction === "asc" ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                ))}
                            </button>
                            <input
                              type="text"
                              placeholder="Filter..."
                              value={filters[column] || ""}
                              onChange={(e) =>
                                handleFilterChange(column, e.target.value)
                              }
                              className="text-sm px-2 py-1 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAndSortedData.map((row, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-slate-100 hover:bg-blue-50 transition"
                      >
                        {Array.from(selectedColumns).map((column) => (
                          <td key={column} className="px-4 py-3 text-slate-700">
                            {String(row[column] || "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Chart Configuration */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4">
                  Chart Configuration
                </h3>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Chart Type
                    </label>
                    <select
                      value={chartType}
                      onChange={(e) => setChartType(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="bar">Bar Chart</option>
                      <option value="line">Line Chart</option>
                      <option value="pie">Pie Chart</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      X-Axis
                    </label>
                    <select
                      value={chartConfig.xAxis}
                      onChange={(e) =>
                        setChartConfig((prev) => ({
                          ...prev,
                          xAxis: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select...</option>
                      {columns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Y-Axis (Numeric)
                    </label>
                    <select
                      value={chartConfig.yAxis}
                      onChange={(e) =>
                        setChartConfig((prev) => ({
                          ...prev,
                          yAxis: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select...</option>
                      {numericColumns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Group By (Optional)
                    </label>
                    <select
                      value={chartConfig.groupBy}
                      onChange={(e) =>
                        setChartConfig((prev) => ({
                          ...prev,
                          groupBy: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">None</option>
                      {columns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Chart Display */}
              {getChartData.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <ResponsiveContainer width="100%" height={500}>
                    {chartType === "bar" ? (
                      <BarChart data={getChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {chartConfig.groupBy ? (
                          Object.keys(getChartData[0] || {})
                            .filter((k) => k !== "name")
                            .map((key, idx) => (
                              <Bar
                                key={key}
                                dataKey={key}
                                fill={COLORS[idx % COLORS.length]}
                              />
                            ))
                        ) : (
                          <Bar dataKey="value" fill="#3b82f6" />
                        )}
                      </BarChart>
                    ) : chartType === "line" ? (
                      <LineChart data={getChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {chartConfig.groupBy ? (
                          Object.keys(getChartData[0] || {})
                            .filter((k) => k !== "name")
                            .map((key, idx) => (
                              <Line
                                key={key}
                                type="monotone"
                                dataKey={key}
                                stroke={COLORS[idx % COLORS.length]}
                              />
                            ))
                        ) : (
                          <Line
                            type="monotone"
                            dataKey="value"
                            stroke="#3b82f6"
                          />
                        )}
                      </LineChart>
                    ) : (
                      <RePieChart>
                        <Pie
                          data={getChartData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) =>
                            `${name}: ${(percent * 100).toFixed(0)}%`
                          }
                          outerRadius={150}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {getChartData.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </RePieChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {/* Chat View */}
          {view === "chat" && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-[calc(100vh-280px)] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-slate-800">
                  AI Assistant
                </h2>
                <button
                  onClick={() => setShowKeyInput(!showKeyInput)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition"
                >
                  {geminiKey ? "Change API Key" : "Set API Key"}
                </button>
              </div>

              {showKeyInput && (
                <div className="mb-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Google Gemini API Key
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder="Enter your Gemini API key..."
                      value={geminiKey}
                      onChange={(e) => setGeminiKey(e.target.value)}
                      className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      onClick={() => setShowKeyInput(false)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
                    >
                      Save
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Get your free API key from{" "}
                    <a
                      href="https://makersuite.google.com/app/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Google AI Studio
                    </a>
                  </p>
                </div>
              )}

              <div className="flex-1 overflow-y-auto mb-4 space-y-4">
                {chatMessages.length === 0 && (
                  <div className="text-center text-slate-400 py-20">
                    <MessageSquare className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium">
                      Ask me anything about your data!
                    </p>
                    <p className="text-sm mt-2">
                      Examples: "How many records do we have?", "Show me a
                      summary by department", "What are the top 5 categories?"
                    </p>
                  </div>
                )}

                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${
                      msg.type === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-3xl px-4 py-3 rounded-xl ${
                        msg.type === "user"
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {msg.type === "ai" ? (
                        <div className="prose prose-sm max-w-none prose-headings:text-slate-800 prose-p:text-slate-700 prose-strong:text-slate-800 prose-code:bg-slate-200 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-pre:bg-slate-800 prose-pre:text-slate-100 prose-ul:text-slate-700 prose-ol:text-slate-700 prose-li:text-slate-700">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.text}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        msg.text
                      )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-slate-100 px-4 py-3 rounded-xl flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span className="text-slate-600">
                        Analyzing your data...
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && !isLoading && userInput) {
                      askGemini(userInput);
                      setUserInput("");
                    }
                  }}
                  placeholder="Ask about your data..."
                  className="flex-1 px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={isLoading}
                />
                <button
                  onClick={() => {
                    if (userInput && !isLoading) {
                      askGemini(userInput);
                      setUserInput("");
                    }
                  }}
                  disabled={isLoading || !userInput}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium transition"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
