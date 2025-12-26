import React, { useState, useMemo } from "react";
import * as XLSX from "xlsx";
import _ from "lodash";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Upload,
  MessageSquare,
  Filter,
  BarChart3,
  Table,
  Download,
  X,
  Send,
  Loader2,
} from "lucide-react";

const RMGAnalyticsPlatform = () => {
  const [files, setFiles] = useState([]);
  const [allData, setAllData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [view, setView] = useState("upload");
  const [chatMessages, setChatMessages] = useState([]);
  const [userInput, setUserInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [filters, setFilters] = useState({});
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [selectedChart, setSelectedChart] = useState(null);
  const [geminiKey, setGeminiKey] = useState("");
  const [showKeyInput, setShowKeyInput] = useState(true);

  const COLORS = [
    "#3b82f6",
    "#8b5cf6",
    "#ec4899",
    "#f59e0b",
    "#10b981",
    "#06b6d4",
  ];

  const handleFileUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files);
    const newFilesData = [];

    for (const file of uploadedFiles) {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);

      workbook.SheetNames.forEach((sheetName) => {
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        jsonData.forEach((row, idx) => {
          newFilesData.push({
            ...row,
            _fileName: file.name,
            _sheetName: sheetName,
            _rowId: `${file.name}_${sheetName}_${idx}`,
          });
        });
      });
    }

    setFiles((prev) => [...prev, ...uploadedFiles]);
    setAllData((prev) => [...prev, ...newFilesData]);
    setFilteredData((prev) => [...prev, ...newFilesData]);

    if (view === "upload") setView("table");
  };

  const columns = useMemo(() => {
    if (allData.length === 0) return [];
    const cols = new Set();
    allData.forEach((row) => {
      Object.keys(row).forEach((key) => {
        if (!key.startsWith("_")) cols.add(key);
      });
    });
    return Array.from(cols);
  }, [allData]);

  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });

    const sorted = _.orderBy(filteredData, [key], [direction]);
    setFilteredData(sorted);
  };

  const handleFilter = (column, value) => {
    const newFilters = { ...filters, [column]: value };
    setFilters(newFilters);

    let filtered = allData;
    Object.entries(newFilters).forEach(([col, val]) => {
      if (val) {
        filtered = filtered.filter((row) =>
          String(row[col]).toLowerCase().includes(val.toLowerCase())
        );
      }
    });
    setFilteredData(filtered);
  };

  const clearFilters = () => {
    setFilters({});
    setFilteredData(allData);
  };

  const askGemini = async (question) => {
    if (!geminiKey) {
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
      const dataContext = {
        totalRows: allData.length,
        columns: columns,
        sampleData: allData.slice(0, 5),
        summary: {
          files: files.map((f) => f.name),
          uniqueSheets: [...new Set(allData.map((r) => r._sheetName))],
        },
      };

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
                    text: `You are a data analyst assistant for a Resource Management Group. 
              
Context: The user has uploaded ${
                      allData.length
                    } rows of data with columns: ${columns.join(", ")}

Sample data (first 5 rows): ${JSON.stringify(dataContext.sampleData, null, 2)}

User question: ${question}

Provide a clear, actionable answer. If the question requires specific data analysis, describe what patterns or insights you see. If it requires filtering or calculation, explain the logic and provide approximate answers based on the sample data.`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1000,
            },
          }),
        }
      );

      const data = await response.json();
      const aiResponse =
        data.candidates?.[0]?.content?.parts?.[0]?.text ||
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

  const generateChart = (type, xKey, yKey) => {
    if (!xKey || !yKey) return;

    const grouped = _.groupBy(filteredData, xKey);
    const chartData = Object.entries(grouped)
      .map(([key, values]) => ({
        name: key,
        value: values.length,
        sum: _.sumBy(values, yKey) || 0,
      }))
      .slice(0, 10);

    setSelectedChart({ type, data: chartData, xKey, yKey });
  };

  const exportData = () => {
    const ws = XLSX.utils.json_to_sheet(filteredData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Filtered Data");
    XLSX.writeFile(wb, "rmg_export.xlsx");
  };

  if (showKeyInput && !geminiKey) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 max-w-md w-full border border-white/20 shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">
              RMG Analytics
            </h1>
            <p className="text-gray-300">
              Enter your Google Gemini API key to get started
            </p>
          </div>

          <input
            type="password"
            placeholder="Enter Gemini API Key"
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
          />

          <button
            onClick={() => geminiKey && setShowKeyInput(false)}
            disabled={!geminiKey}
            className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Continue
          </button>

          <p className="text-xs text-gray-400 mt-4 text-center">
            Get your free API key from{" "}
            <a
              href="https://makersuite.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline"
            >
              Google AI Studio
            </a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <div className="bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">
                  RMG Analytics Platform
                </h1>
                <p className="text-xs text-gray-400">
                  {allData.length} rows loaded
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setView("upload")}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${
                  view === "upload"
                    ? "bg-blue-500 text-white"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                <Upload className="w-4 h-4" />
                Upload
              </button>
              <button
                onClick={() => setView("table")}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${
                  view === "table"
                    ? "bg-blue-500 text-white"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                <Table className="w-4 h-4" />
                Data
              </button>
              <button
                onClick={() => setView("chat")}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${
                  view === "chat"
                    ? "bg-blue-500 text-white"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                AI Chat
              </button>
              <button
                onClick={() => setView("charts")}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${
                  view === "charts"
                    ? "bg-blue-500 text-white"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Charts
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Upload View */}
        {view === "upload" && (
          <div className="flex flex-col items-center justify-center py-20">
            <label className="cursor-pointer">
              <div className="w-64 h-64 border-4 border-dashed border-white/30 rounded-2xl flex flex-col items-center justify-center hover:border-blue-500 hover:bg-white/5 transition-all">
                <Upload className="w-16 h-16 text-white/50 mb-4" />
                <p className="text-white font-semibold mb-2">
                  Upload Excel Files
                </p>
                <p className="text-gray-400 text-sm text-center px-4">
                  Support for multiple files with multiple sheets
                </p>
              </div>
              <input
                type="file"
                multiple
                accept=".xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {files.length > 0 && (
              <div className="mt-8 bg-white/10 backdrop-blur-lg rounded-xl p-6 max-w-2xl w-full">
                <h3 className="text-white font-semibold mb-4">Loaded Files:</h3>
                {files.map((file, idx) => (
                  <div
                    key={idx}
                    className="text-gray-300 text-sm mb-2 flex items-center gap-2"
                  >
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    {file.name}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Table View */}
        {view === "table" && allData.length > 0 && (
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">Data Table</h2>
              <div className="flex gap-2">
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 flex items-center gap-2"
                >
                  <X className="w-4 h-4" />
                  Clear Filters
                </button>
                <button
                  onClick={exportData}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/20">
                    {columns.map((col) => (
                      <th key={col} className="text-left p-3">
                        <div
                          className="text-white font-semibold mb-2 cursor-pointer hover:text-blue-400"
                          onClick={() => handleSort(col)}
                        >
                          {col}
                          {sortConfig.key === col && (
                            <span className="ml-1">
                              {sortConfig.direction === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          placeholder="Filter..."
                          value={filters[col] || ""}
                          onChange={(e) => handleFilter(col, e.target.value)}
                          className="w-full px-2 py-1 bg-white/10 border border-white/20 rounded text-white text-xs placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredData.slice(0, 100).map((row, idx) => (
                    <tr
                      key={row._rowId}
                      className="border-b border-white/10 hover:bg-white/5"
                    >
                      {columns.map((col) => (
                        <td key={col} className="p-3 text-gray-300">
                          {String(row[col] || "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredData.length > 100 && (
              <p className="text-gray-400 text-sm mt-4 text-center">
                Showing first 100 of {filteredData.length} rows
              </p>
            )}
          </div>
        )}

        {/* Chat View */}
        {view === "chat" && (
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 h-[calc(100vh-200px)] flex flex-col">
            <h2 className="text-xl font-bold text-white mb-4">AI Assistant</h2>

            <div className="flex-1 overflow-y-auto mb-4 space-y-4">
              {chatMessages.length === 0 && (
                <div className="text-center text-gray-400 py-20">
                  <MessageSquare className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>Ask me anything about your data!</p>
                  <p className="text-sm mt-2">
                    Examples: "How many resources do we have?", "Show me by
                    department"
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
                    className={`max-w-2xl px-4 py-3 rounded-lg ${
                      msg.type === "user"
                        ? "bg-blue-500 text-white"
                        : "bg-white/10 text-gray-200"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white/10 px-4 py-3 rounded-lg flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                    <span className="text-gray-300">Analyzing...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyPress={(e) =>
                  e.key === "Enter" &&
                  !isLoading &&
                  userInput &&
                  askGemini(userInput) &&
                  setUserInput("")
                }
                placeholder="Ask about your data..."
                className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Charts View */}
        {view === "charts" && (
          <div className="space-y-6">
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">
                Generate Chart
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <select
                  onChange={(e) =>
                    generateChart("bar", e.target.value, columns[1])
                  }
                  className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select X-Axis</option>
                  {columns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>

                <select
                  onChange={(e) =>
                    selectedChart &&
                    generateChart(
                      selectedChart.type,
                      selectedChart.xKey,
                      e.target.value
                    )
                  }
                  className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Y-Axis</option>
                  {columns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>

                <select
                  onChange={(e) =>
                    selectedChart &&
                    generateChart(
                      e.target.value,
                      selectedChart.xKey,
                      selectedChart.yKey
                    )
                  }
                  className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="bar">Bar Chart</option>
                  <option value="line">Line Chart</option>
                  <option value="pie">Pie Chart</option>
                </select>
              </div>

              {selectedChart && (
                <ResponsiveContainer width="100%" height={400}>
                  {selectedChart.type === "bar" && (
                    <BarChart data={selectedChart.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                      <XAxis dataKey="name" stroke="#fff" />
                      <YAxis stroke="#fff" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1e293b",
                          border: "none",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="value" fill="#3b82f6" />
                    </BarChart>
                  )}
                  {selectedChart.type === "line" && (
                    <LineChart data={selectedChart.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                      <XAxis dataKey="name" stroke="#fff" />
                      <YAxis stroke="#fff" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1e293b",
                          border: "none",
                          borderRadius: "8px",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#3b82f6"
                        strokeWidth={2}
                      />
                    </LineChart>
                  )}
                  {selectedChart.type === "pie" && (
                    <PieChart>
                      <Pie
                        data={selectedChart.data}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={120}
                        label
                      >
                        {selectedChart.data.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1e293b",
                          border: "none",
                          borderRadius: "8px",
                        }}
                      />
                    </PieChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RMGAnalyticsPlatform;
