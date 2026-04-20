import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

export default function LiveInsightAIPlatform() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [cleanedData, setCleanedData] = useState([]);
  const [editingRowIndex, setEditingRowIndex] = useState(null);
  const [newRow, setNewRow] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [filterColumn, setFilterColumn] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [chartType, setChartType] = useState("bar");
  const [chartXKey, setChartXKey] = useState("");
  const [chartYKey, setChartYKey] = useState("");
  const [validationReport, setValidationReport] = useState({
    totalRows: 0,
    totalColumns: 0,
    duplicateRowsRemoved: 0,
    emptyCellsFound: 0,
    status: "No file uploaded",
  });

  const API_BASE = "https://liveinsight-backend.onrender.com";

  const sections = [
    {
      id: "dashboard",
      title: "Real-Time Dashboard",
      subtitle: "LiveInsight AI – Real-Time Excel Analytics Dashboard",
      description:
        "Upload CSV or Excel files, validate and clean data, and view KPIs, charts, and automatic insights in one place.",
      features: [
        "Real-time KPI cards",
        "Interactive charts",
        "Upload and preview dataset",
        "Automatic business insights",
      ],
    },
    {
      id: "multisheet",
      title: "Multi-Sheet Analysis",
      subtitle: "Multi-Sheet Data Analysis & Visualization System",
      description:
        "Represents linked data processing, transformation flow, and future support for multiple related sheets.",
      features: [
        "Sheet relationship handling",
        "Data transformation flow",
        "Dynamic chart-ready structure",
        "Pattern discovery support",
      ],
    },
    {
      id: "sales",
      title: "Sales Analytics",
      subtitle: "Sales Performance Analytics Dashboard",
      description:
        "Track revenue, profit, category performance, region performance, and payment mode behavior.",
      features: [
        "Revenue and profit KPIs",
        "Region and category analysis",
        "Payment mode analysis",
        "Business recommendations",
      ],
    },
    {
      id: "workspace",
      title: "Smart Data Workspace",
      subtitle: "In-App Editing, Data Management & Live Visualization",
      description:
        "Edit uploaded cleaned data directly inside the website and instantly see updated custom visuals from the modified dataset.",
      features: [
        "Validation and cleaning engine",
        "Duplicate removal",
        "Editable workspace table",
        "Custom live visualization",
      ],
    },
    {
      id: "feedback",
      title: "Project Feedback",
      subtitle: "User Review & Improvement Suggestions",
      description:
        "Collect feedback about usability, dashboard quality, insights, and feature improvements.",
      features: [
        "Feedback form",
        "Rating input",
        "Suggestion box",
        "Improvement capture",
      ],
    },
  ];

  const pieColors = ["#0f172a", "#334155", "#475569", "#64748b", "#94a3b8"];

  const toNumber = (value) => {
    if (value === null || value === undefined || value === "") return 0;
    return Number(String(value).replace(/[^\d.-]/g, "")) || 0;
  };

  const isNumericValue = (value) => {
    if (value === null || value === undefined || value === "") return false;
    return !Number.isNaN(Number(String(value).replace(/[^\d.-]/g, "")));
  };

  const fetchBackendData = async () => {
    try {
      const response = await fetch(`${API_BASE}/data/`);
      const result = await response.json();

      const rows = result.data || [];
      setCleanedData(rows);

      if (rows.length > 0) {
        const keys = Object.keys(rows[0]);
        const numericKeys = keys.filter((key) =>
          rows.some((row) => isNumericValue(row[key]))
        );
        const textKeys = keys.filter((key) => !numericKeys.includes(key));

        if (!chartXKey && keys.length > 0) {
          setChartXKey(textKeys[0] || keys[0]);
        }
        if (!chartYKey && numericKeys.length > 0) {
          setChartYKey(numericKeys[0]);
        }
      }

      setValidationReport((prev) => ({
        ...prev,
        totalRows: rows.length,
        totalColumns: rows.length > 0 ? Object.keys(rows[0]).length : 0,
        status:
          rows.length > 0 ? "Workspace loaded from backend" : prev.status,
      }));
    } catch (error) {
      console.error("Failed to fetch backend data:", error);
      setValidationReport((prev) => ({
        ...prev,
        status: `Failed to fetch backend data: ${error.message}`,
      }));
    }
  };

  useEffect(() => {
    fetchBackendData();
  }, []);

  const saveWorkspaceToBackend = async (
    updatedData,
    statusMessage = "Workspace saved successfully"
  ) => {
    setIsSaving(true);
    try {
      const response = await fetch(`${API_BASE}/save-workspace/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data: updatedData }),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || "Failed to save workspace");
      }

      setValidationReport((prev) => ({
        ...prev,
        totalRows: updatedData.length,
        totalColumns:
          updatedData.length > 0
            ? Object.keys(updatedData[0]).length
            : prev.totalColumns,
        status: statusMessage,
      }));

      return true;
    } catch (error) {
      console.error("Save failed:", error);
      setValidationReport((prev) => ({
        ...prev,
        status: `Save failed: ${error.message}`,
      }));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_BASE}/upload/`, {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        setValidationReport({
          totalRows: 0,
          totalColumns: 0,
          duplicateRowsRemoved: 0,
          emptyCellsFound: 0,
          status: result.error || "Upload failed",
        });
        return;
      }

      setCleanedData(result.data || []);
      setValidationReport({
        totalRows: result.rows || 0,
        totalColumns: result.columns ? result.columns.length : 0,
        duplicateRowsRemoved: 0,
        emptyCellsFound: 0,
        status: result.message || "Upload successful",
      });

      if (result.columns?.length > 0) {
        const keys = result.columns;
        const sampleRows = result.data || [];
        const numericKeys = keys.filter((key) =>
          sampleRows.some((row) => isNumericValue(row[key]))
        );
        const textKeys = keys.filter((key) => !numericKeys.includes(key));
        setChartXKey(textKeys[0] || keys[0]);
        setChartYKey(numericKeys[0] || "");
      }

      await fetchBackendData();
    } catch (error) {
      console.error("Upload failed:", error);
      setValidationReport({
        totalRows: 0,
        totalColumns: 0,
        duplicateRowsRemoved: 0,
        emptyCellsFound: 0,
        status: `Upload failed: ${error.message}`,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleEditRow = (index) => {
    setEditingRowIndex(index);
  };

  const handleCellChange = (rowIndex, column, value) => {
    const updated = [...cleanedData];
    updated[rowIndex] = { ...updated[rowIndex], [column]: value };
    setCleanedData(updated);
  };

  const handleSaveRow = async () => {
    setEditingRowIndex(null);
    const ok = await saveWorkspaceToBackend(
      cleanedData,
      "Row updated and saved to backend"
    );
    if (ok) {
      await fetchBackendData();
    }
  };

  const handleDeleteRow = async (index) => {
    const updated = cleanedData.filter((_, i) => i !== index);
    setCleanedData(updated);
    if (editingRowIndex === index) {
      setEditingRowIndex(null);
    }
    const ok = await saveWorkspaceToBackend(
      updated,
      "Row deleted and saved to backend"
    );
    if (ok) {
      await fetchBackendData();
    }
  };

  const handleNewRowChange = (column, value) => {
    setNewRow((prev) => ({ ...prev, [column]: value }));
  };

  const handleAddRow = async () => {
    if (previewColumns.length === 0) return;

    const completeRow = {};
    previewColumns.forEach((column) => {
      completeRow[column] = newRow[column] || "";
    });

    const hasValue = Object.values(completeRow).some(
      (value) => String(value).trim() !== ""
    );
    if (!hasValue) return;

    const updated = [...cleanedData, completeRow];
    setCleanedData(updated);
    setNewRow({});

    const ok = await saveWorkspaceToBackend(
      updated,
      "New row added and saved to backend"
    );
    if (ok) {
      await fetchBackendData();
    }
  };

  const filteredWorkspaceData = useMemo(() => {
    let rows = [...cleanedData];

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      rows = rows.filter((row) =>
        Object.values(row).some((value) =>
          String(value).toLowerCase().includes(term)
        )
      );
    }

    if (filterColumn && filterValue.trim()) {
      rows = rows.filter((row) =>
        String(row[filterColumn] || "")
          .toLowerCase()
          .includes(filterValue.toLowerCase())
      );
    }

    return rows;
  }, [cleanedData, searchTerm, filterColumn, filterValue]);

  const stats = useMemo(() => {
    if (cleanedData.length === 0) {
      return [
        { label: "Total Sales", value: "₹0" },
        { label: "Net Profit", value: "₹0" },
        { label: "Rows Processed", value: "0" },
        { label: "Total Quantity", value: "0" },
      ];
    }

    const totalSales = cleanedData.reduce(
      (sum, row) => sum + toNumber(row.total_sales || row.sales || 0),
      0
    );
    const totalProfit = cleanedData.reduce(
      (sum, row) => sum + toNumber(row.profit || 0),
      0
    );
    const totalQuantity = cleanedData.reduce(
      (sum, row) => sum + toNumber(row.quantity || 0),
      0
    );

    return [
      { label: "Total Sales", value: `₹${totalSales.toLocaleString()}` },
      { label: "Net Profit", value: `₹${totalProfit.toLocaleString()}` },
      { label: "Rows Processed", value: `${cleanedData.length}` },
      { label: "Total Quantity", value: `${totalQuantity}` },
    ];
  }, [cleanedData]);

  const regionSalesData = useMemo(() => {
    if (cleanedData.length === 0) return [];
    const grouped = {};
    cleanedData.forEach((row) => {
      const region = row.region || "Unknown";
      const sales = toNumber(row.total_sales || row.sales || 0);
      grouped[region] = (grouped[region] || 0) + sales;
    });
    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [cleanedData]);

  const categoryProfitData = useMemo(() => {
    if (cleanedData.length === 0) return [];
    const grouped = {};
    cleanedData.forEach((row) => {
      const category = row.category || "Unknown";
      const profit = toNumber(row.profit || 0);
      grouped[category] = (grouped[category] || 0) + profit;
    });
    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [cleanedData]);

  const paymentModeData = useMemo(() => {
    if (cleanedData.length === 0) return [];
    const grouped = {};
    cleanedData.forEach((row) => {
      const paymentMode = row.payment_mode || "Unknown";
      grouped[paymentMode] = (grouped[paymentMode] || 0) + 1;
    });
    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [cleanedData]);

  const insights = useMemo(() => {
    if (cleanedData.length === 0) {
      return [
        "Upload a dataset to generate dashboard insights.",
        "KPIs and charts will refresh from backend data.",
        "Sales and payment patterns will appear after upload.",
      ];
    }

    const topRegion = [...regionSalesData].sort((a, b) => b.value - a.value)[0];
    const topCategory = [...categoryProfitData].sort((a, b) => b.value - a.value)[0];
    const topPayment = [...paymentModeData].sort((a, b) => b.value - a.value)[0];

    return [
      `Top sales region: ${topRegion?.name || "N/A"} with ₹${(
        topRegion?.value || 0
      ).toLocaleString()}.`,
      `Highest profit category: ${topCategory?.name || "N/A"} with ₹${(
        topCategory?.value || 0
      ).toLocaleString()}.`,
      `Most used payment mode: ${topPayment?.name || "N/A"} with ${
        topPayment?.value || 0
      } orders.`,
    ];
  }, [cleanedData, regionSalesData, categoryProfitData, paymentModeData]);

  const previewColumns =
    cleanedData.length > 0 ? Object.keys(cleanedData[0]) : [];

  const numericColumns = useMemo(() => {
    if (cleanedData.length === 0) return [];
    return previewColumns.filter((column) =>
      cleanedData.some((row) => isNumericValue(row[column]))
    );
  }, [cleanedData, previewColumns]);

  const categoricalColumns = useMemo(() => {
    if (cleanedData.length === 0) return [];
    return previewColumns.filter((column) => !numericColumns.includes(column));
  }, [previewColumns, numericColumns, cleanedData]);

  useEffect(() => {
    if (cleanedData.length > 0) {
      if (!chartXKey && previewColumns.length > 0) {
        setChartXKey(categoricalColumns[0] || previewColumns[0]);
      }
      if (!chartYKey && numericColumns.length > 0) {
        setChartYKey(numericColumns[0]);
      }
    }
  }, [cleanedData, chartXKey, chartYKey, previewColumns, categoricalColumns, numericColumns]);

  const customChartData = useMemo(() => {
    if (!chartXKey || !chartYKey || filteredWorkspaceData.length === 0) return [];

    const grouped = {};
    filteredWorkspaceData.forEach((row) => {
      const xVal = row[chartXKey] || "Unknown";
      const yVal = toNumber(row[chartYKey] || 0);
      grouped[xVal] = (grouped[xVal] || 0) + yVal;
    });

    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [filteredWorkspaceData, chartXKey, chartYKey]);

  const renderCustomChart = (data) => {
    if (!data.length) {
      return (
        <div className="flex h-full items-center justify-center text-sm text-slate-500">
          Choose chart fields or upload data to view visualization
        </div>
      );
    }

    if (chartType === "bar") {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="value" fill="#0f172a" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === "line") {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="value" stroke="#0f172a" strokeWidth={3} />
          </LineChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === "area") {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Area type="monotone" dataKey="value" stroke="#0f172a" fill="#94a3b8" />
          </AreaChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === "pie") {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" outerRadius={90} label>
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={pieColors[index % pieColors.length]}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      );
    }

    return null;
  };

  const downloadCleanedCSV = () => {
    if (cleanedData.length === 0) return;

    const headers = Object.keys(cleanedData[0]);
    const csvRows = [
      headers.join(","),
      ...cleanedData.map((row) =>
        headers
          .map((header) => `"${String(row[header] ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ];

    const blob = new Blob([csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "cleaned_workspace_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b bg-white/90 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 md:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                Unified Analytics Project
              </p>
              <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                LiveInsight AI – Smart Data Workspace & Analytics Platform
              </h1>
              <p className="mt-2 max-w-3xl text-sm text-slate-600 md:text-base">
                A combined platform for file upload, validation, cleaning,
                sales analytics, editable workspace management, dashboards,
                insights, and user feedback.
              </p>
            </div>
            <div className="rounded-2xl border bg-slate-100 px-4 py-3 text-sm text-slate-700 shadow-sm">
              Custom charts + live workspace visuals
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <section className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 p-6 text-white shadow-xl md:p-8">
          <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <div>
              <h2 className="text-2xl font-bold md:text-3xl">
                Platform Overview
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-200 md:text-base">
                Users upload files to the backend, the backend validates and
                cleans the data, and the frontend displays KPIs, editable
                workspace tables, custom charts, and insights from the modified
                dataset.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white/10 p-4 shadow-lg backdrop-blur"
                >
                  <div className="text-sm text-slate-200">{stat.label}</div>
                  <div className="mt-2 text-2xl font-bold">{stat.value}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-8 rounded-3xl border bg-white p-6 shadow-sm">
          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <h2 className="text-xl font-bold md:text-2xl">Upload File</h2>
              <p className="mt-1 text-sm text-slate-600">
                Upload a CSV or Excel file to the FastAPI backend.
              </p>
            </div>

            <label className="cursor-pointer rounded-2xl bg-slate-900 px-5 py-3 text-center text-sm font-semibold text-white shadow-sm">
              {isUploading ? "Uploading..." : "Choose CSV / Excel"}
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-2xl border bg-slate-50 p-4">
              <div className="text-sm text-slate-500">Uploaded File</div>
              <div className="mt-2 font-semibold text-slate-800">
                {uploadedFileName || "No file selected"}
              </div>
            </div>
            <div className="rounded-2xl border bg-slate-50 p-4">
              <div className="text-sm text-slate-500">Rows</div>
              <div className="mt-2 text-xl font-bold">
                {validationReport.totalRows}
              </div>
            </div>
            <div className="rounded-2xl border bg-slate-50 p-4">
              <div className="text-sm text-slate-500">Columns</div>
              <div className="mt-2 text-xl font-bold">
                {validationReport.totalColumns}
              </div>
            </div>
            <div className="rounded-2xl border bg-slate-50 p-4">
              <div className="text-sm text-slate-500">Save State</div>
              <div className="mt-2 text-sm font-semibold text-slate-800">
                {isSaving ? "Saving..." : "Ready"}
              </div>
            </div>
            <div className="rounded-2xl border bg-slate-50 p-4">
              <div className="text-sm text-slate-500">Status</div>
              <div className="mt-2 text-sm font-semibold text-slate-800">
                {validationReport.status}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 rounded-3xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold md:text-2xl">Custom Visualization Controls</h2>
          <p className="mt-1 text-sm text-slate-600">
            These custom chart settings apply across your visualization areas and update from modified workspace data.
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-3 lg:grid-cols-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Chart Type
              </label>
              <select
                value={chartType}
                onChange={(e) => setChartType(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              >
                <option value="bar">Bar Chart</option>
                <option value="line">Line Chart</option>
                <option value="area">Area Chart</option>
                <option value="pie">Pie Chart</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                X-Axis / Category
              </label>
              <select
                value={chartXKey}
                onChange={(e) => setChartXKey(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              >
                <option value="">Select column</option>
                {categoricalColumns.map((column) => (
                  <option key={column} value={column}>
                    {column}
                  </option>
                ))}
                {previewColumns
                  .filter((column) => !categoricalColumns.includes(column))
                  .map((column) => (
                    <option key={column} value={column}>
                      {column}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Y-Axis / Value
              </label>
              <select
                value={chartYKey}
                onChange={(e) => setChartYKey(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              >
                <option value="">Select numeric column</option>
                {numericColumns.map((column) => (
                  <option key={column} value={column}>
                    {column}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <div className="rounded-3xl border bg-white p-4 shadow-sm md:p-6">
            <div className="overflow-x-auto">
              <div className="flex min-w-max gap-3 pb-2">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveTab(section.id)}
                    className={`rounded-2xl px-5 py-3 text-sm font-semibold shadow-sm transition ${
                      activeTab === section.id
                        ? "bg-slate-900 text-white"
                        : "border bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {section.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-6">
          {sections
            .filter((section) => section.id === activeTab)
            .map((section) => (
              <div
                key={section.id}
                className="rounded-3xl border bg-white p-6 shadow-sm md:p-8"
              >
                <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                      {section.subtitle}
                    </p>
                    <h3 className="mt-2 text-2xl font-bold md:text-3xl">
                      {section.title}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-slate-600 md:text-base">
                      {section.description}
                    </p>

                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      {section.features.map((feature) => (
                        <div
                          key={feature}
                          className="rounded-2xl border bg-slate-50 p-4 text-sm text-slate-700"
                        >
                          {feature}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-3xl border bg-slate-50 p-5">
                    {section.id === "dashboard" && (
                      <div className="space-y-6">
                        <div className="grid gap-3 sm:grid-cols-2">
                          {stats.map((stat) => (
                            <div
                              key={stat.label}
                              className="rounded-2xl bg-white p-4 shadow-sm"
                            >
                              <div className="text-sm text-slate-500">
                                {stat.label}
                              </div>
                              <div className="mt-2 text-2xl font-bold">
                                {stat.value}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div>
                          <h4 className="mb-3 text-lg font-bold">
                            Custom Dashboard Visualization
                          </h4>
                          <div className="h-72 rounded-2xl bg-white p-4">
                            {renderCustomChart(customChartData)}
                          </div>
                        </div>

                        <div>
                          <h4 className="mb-3 text-lg font-bold">Auto Insights</h4>
                          <div className="space-y-3">
                            {insights.map((insight) => (
                              <div
                                key={insight}
                                className="rounded-2xl bg-white p-4 text-sm text-slate-700 shadow-sm"
                              >
                                {insight}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {section.id === "multisheet" && (
                      <div className="space-y-3 text-sm text-slate-700">
                        <div className="rounded-2xl bg-white p-4 shadow-sm">
                          Sheet 1: Orders
                        </div>
                        <div className="rounded-2xl bg-white p-4 shadow-sm">
                          Sheet 2: Customers
                        </div>
                        <div className="rounded-2xl bg-white p-4 shadow-sm">
                          Sheet 3: Products
                        </div>
                        <div className="rounded-2xl border-2 border-dashed border-slate-300 p-4 text-center font-medium">
                          Custom visual logic will also support future multi-sheet views
                        </div>
                      </div>
                    )}

                    {section.id === "sales" && (
                      <div className="space-y-6">
                        <div>
                          <h4 className="mb-3 text-lg font-bold">
                            Sales Visualization
                          </h4>
                          <div className="h-72 rounded-2xl bg-white p-4">
                            {renderCustomChart(customChartData)}
                          </div>
                        </div>

                        <div>
                          <h4 className="mb-3 text-lg font-bold">
                            Payment Mode Snapshot
                          </h4>
                          <div className="h-72 rounded-2xl bg-white p-4">
                            {paymentModeData.length > 0 ? (
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={paymentModeData}
                                    dataKey="value"
                                    nameKey="name"
                                    outerRadius={90}
                                    label
                                  >
                                    {paymentModeData.map((entry, index) => (
                                      <Cell
                                        key={`cell-${index}`}
                                        fill={
                                          pieColors[index % pieColors.length]
                                        }
                                      />
                                    ))}
                                  </Pie>
                                  <Tooltip />
                                  <Legend />
                                </PieChart>
                              </ResponsiveContainer>
                            ) : (
                              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                                Upload a file to view payment mode analysis
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {section.id === "workspace" && (
                      <div>
                        <div className="mb-4 flex items-center justify-between">
                          <h4 className="text-lg font-bold">
                            Editable Workspace Data
                          </h4>
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                            {cleanedData.length > 0
                              ? "Saved to Backend"
                              : "No Data Yet"}
                          </span>
                        </div>

                        {previewColumns.length > 0 ? (
                          <>
                            <div className="mb-4 grid gap-3 md:grid-cols-3">
                              <input
                                type="text"
                                placeholder="Search any value"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="rounded-xl border px-3 py-2 text-sm"
                              />
                              <select
                                value={filterColumn}
                                onChange={(e) => setFilterColumn(e.target.value)}
                                className="rounded-xl border px-3 py-2 text-sm"
                              >
                                <option value="">Select filter column</option>
                                {previewColumns.map((column) => (
                                  <option key={column} value={column}>
                                    {column}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                placeholder="Filter value"
                                value={filterValue}
                                onChange={(e) => setFilterValue(e.target.value)}
                                className="rounded-xl border px-3 py-2 text-sm"
                              />
                            </div>

                            <div className="mb-4 flex flex-wrap gap-3">
                              <button
                                onClick={downloadCleanedCSV}
                                className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm"
                              >
                                Download Cleaned CSV
                              </button>
                              <button
                                onClick={() => {
                                  setSearchTerm("");
                                  setFilterColumn("");
                                  setFilterValue("");
                                }}
                                className="rounded-2xl border px-4 py-2 text-sm font-semibold"
                              >
                                Clear Filters
                              </button>
                            </div>

                            <div className="overflow-x-auto rounded-2xl border bg-white">
                              <table className="min-w-full text-sm">
                                <thead className="bg-slate-100 text-slate-600">
                                  <tr>
                                    {previewColumns.map((column) => (
                                      <th
                                        key={column}
                                        className="border-b px-3 py-3 text-left text-xs font-bold uppercase tracking-wide"
                                      >
                                        {column}
                                      </th>
                                    ))}
                                    <th className="border-b px-3 py-3 text-left text-xs font-bold uppercase tracking-wide">
                                      Actions
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {filteredWorkspaceData.map((row, rowIndex) => {
                                    const actualIndex = cleanedData.indexOf(row);
                                    return (
                                      <tr
                                        key={rowIndex}
                                        className="border-b last:border-b-0"
                                      >
                                        {previewColumns.map((column) => (
                                          <td
                                            key={column}
                                            className="px-3 py-3 text-slate-700"
                                          >
                                            {editingRowIndex === actualIndex ? (
                                              <input
                                                value={row[column]}
                                                onChange={(e) =>
                                                  handleCellChange(
                                                    actualIndex,
                                                    column,
                                                    e.target.value
                                                  )
                                                }
                                                className="w-full rounded border px-2 py-1"
                                              />
                                            ) : (
                                              row[column]
                                            )}
                                          </td>
                                        ))}
                                        <td className="px-3 py-3">
                                          <div className="flex flex-wrap gap-2">
                                            {editingRowIndex === actualIndex ? (
                                              <button
                                                onClick={handleSaveRow}
                                                className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
                                              >
                                                Save
                                              </button>
                                            ) : (
                                              <button
                                                onClick={() =>
                                                  handleEditRow(actualIndex)
                                                }
                                                className="rounded-xl border px-3 py-1 text-xs font-semibold"
                                              >
                                                Edit
                                              </button>
                                            )}
                                            <button
                                              onClick={() =>
                                                handleDeleteRow(actualIndex)
                                              }
                                              className="rounded-xl border px-3 py-1 text-xs font-semibold"
                                            >
                                              Delete
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>

                            <div className="mt-4 rounded-2xl border bg-white p-4">
                              <h5 className="mb-3 text-sm font-bold text-slate-700">
                                Add New Row
                              </h5>
                              <div className="grid gap-3 md:grid-cols-2">
                                {previewColumns.map((column) => (
                                  <input
                                    key={column}
                                    placeholder={column}
                                    value={newRow[column] || ""}
                                    onChange={(e) =>
                                      handleNewRowChange(column, e.target.value)
                                    }
                                    className="rounded-xl border px-3 py-2 text-sm"
                                  />
                                ))}
                              </div>
                              <button
                                onClick={handleAddRow}
                                className="mt-4 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm"
                              >
                                Add Row
                              </button>
                            </div>

                            <div className="mt-6">
                              <h4 className="mb-3 text-lg font-bold">
                                Workspace Live Visualization
                              </h4>
                              <div className="h-80 rounded-2xl border bg-white p-4">
                                {renderCustomChart(customChartData)}
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="rounded-2xl border bg-white p-6 text-sm text-slate-500">
                            Upload a file to open the editable workspace.
                          </div>
                        )}
                      </div>
                    )}

                    {section.id === "feedback" && (
                      <div>
                        <h4 className="text-lg font-bold">Feedback Form</h4>
                        <div className="mt-4 space-y-4">
                          <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                              Your Name
                            </label>
                            <input
                              className="w-full rounded-2xl border bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400"
                              placeholder="Enter your name"
                            />
                          </div>
                          <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                              Rating
                            </label>
                            <select className="w-full rounded-2xl border bg-white px-4 py-3 text-sm outline-none focus:border-slate-400">
                              <option>Excellent</option>
                              <option>Good</option>
                              <option>Average</option>
                              <option>Needs Improvement</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                              Suggestions
                            </label>
                            <textarea
                              rows={5}
                              className="w-full rounded-2xl border bg-white px-4 py-3 text-sm outline-none focus:border-slate-400"
                              placeholder="Share feedback about dashboard, workspace, insights, or features"
                            />
                          </div>
                          <button className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm">
                            Submit Feedback
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
        </section>
      </main>
    </div>
  );
}