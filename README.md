# 📊 RMG Analytics Platform

<div align="center">

![RMG Analytics](https://img.shields.io/badge/RMG-Analytics-blue?style=for-the-badge)
![React](https://img.shields.io/badge/React-19.2.0-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7.2.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind-3.4.19-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

**A powerful, AI-powered analytics platform for Resource Management Groups**

[Features](#-features) • [Installation](#-installation) • [Usage](#-usage) • [Tech Stack](#-tech-stack) • [Contributing](#-contributing)

</div>

---

## 🎯 Overview

RMG Analytics is a modern, full-featured analytics platform designed specifically for Resource Management Groups. Upload multiple Excel files, analyze data with interactive visualizations, and leverage AI-powered insights using Google Gemini to make data-driven decisions faster.

### ✨ Key Highlights

- 📁 **Multi-File Excel Support** - Upload and merge multiple `.xlsx`, `.xls`, and `.csv` files seamlessly
- 🤖 **AI-Powered Analysis** - Integrated Google Gemini AI for natural language data queries
- 📊 **Interactive Visualizations** - Dynamic charts (Bar, Line, Pie) with customizable axes and grouping
- 🔍 **Advanced Filtering** - Real-time search, column filters, and sorting capabilities
- 💾 **Export Functionality** - Export filtered results back to Excel format
- 🎨 **Modern UI** - Beautiful, responsive interface built with Tailwind CSS
- ⚡ **Lightning Fast** - Powered by Vite for optimal performance

---

## 🚀 Features

### 📂 Data Management

- **Multiple File Upload**: Upload and analyze multiple Excel files simultaneously
- **Automatic Sheet Detection**: Automatically processes all sheets from each workbook
- **Source Tracking**: Keeps track of which file and sheet each data row came from
- **Data Cleaning**: Handles empty values and maintains data integrity

### 📈 Data Visualization

- **Bar Charts**: Compare categorical data with grouped or stacked bars
- **Line Charts**: Track trends and patterns over time
- **Pie Charts**: Visualize proportions and distributions
- **Responsive Charts**: Auto-scaling charts that work on any screen size
- **Custom Grouping**: Group data by any column for deeper insights

### 🔎 Data Exploration

- **Global Search**: Search across all columns and rows instantly
- **Column-Level Filters**: Filter each column independently with live updates
- **Smart Sorting**: Click column headers to sort ascending/descending
- **Column Statistics**: View unique counts, numeric aggregations, and value distributions
- **Data Preview**: See first 100 rows with pagination info

### 🤖 AI Assistant

- **Natural Language Queries**: Ask questions about your data in plain English
- **Complete Dataset Analysis**: AI has access to all your data (up to 1000 rows)
- **Smart Aggregations**: Automatic counting, grouping, and statistical analysis
- **Markdown Responses**: Beautifully formatted answers with tables and formatting
- **Context-Aware**: Understands your data structure and column names

### 💾 Export & Sharing

- **Excel Export**: Export filtered and sorted data back to `.xlsx` format
- **Preserves Formatting**: Maintains data types and structure
- **Filtered Exports**: Only export the data you're currently viewing

---

## 📦 Installation

### Prerequisites

- **Node.js** (v18.0 or higher) - [Download here](https://nodejs.org/)
- **npm** or **yarn** package manager
- **Google Gemini API Key** (Free) - [Get yours here](https://makersuite.google.com/app/apikey)

### Quick Start

1. **Clone the repository**

   ```bash
   git clone https://github.com/jambhaleanuj/rmg-analytics.git
   cd rmg-analytics
   ```

2. **Install dependencies**

   ```bash
   npm install
   # or
   yarn install
   ```

3. **Start the development server**

   ```bash
   npm run dev
   # or
   yarn dev
   ```

4. **Open your browser**
   ```
   Navigate to http://localhost:5173
   ```

### Build for Production

```bash
npm run build
npm run preview
```

The optimized production build will be in the `dist` folder.

---

## 📖 Usage

### 1️⃣ Upload Your Data

- Click the **"Upload Files"** button in the header
- Select one or more Excel files (`.xlsx`, `.xls`, `.csv`)
- The platform automatically processes all sheets and displays your data

### 2️⃣ Explore Your Data

**Table View:**

- Click column headers to sort
- Use filter inputs below each column header
- Use the global search bar to find specific values
- View total records, filtered count, and active filters in the stats bar

**Charts View:**

- Select your X-axis (categorical data)
- Select your Y-axis (numeric data)
- Optional: Group by another column for stacked/grouped charts
- Choose between Bar, Line, or Pie chart types

### 3️⃣ Ask the AI Assistant

1. Click **"AI Chat"** in the navigation
2. Enter your Google Gemini API key (one-time setup)
3. Ask questions like:
   - "How many employees are available?"
   - "Show me the top 5 departments by count"
   - "What's the average salary by location?"
   - "Find all records where status is Active"

### 4️⃣ Export Results

- Apply any filters or sorting you need
- Click **"Export"** to download as `.xlsx`
- Open in Excel, Google Sheets, or any spreadsheet software

---

## 🛠️ Tech Stack

### Frontend Framework

- **React 19.2** - Modern React with latest features
- **Vite 7.2** - Next-generation frontend tooling

### UI & Styling

- **Tailwind CSS 3.4** - Utility-first CSS framework
- **Lucide React** - Beautiful, consistent icons
- **PostCSS & Autoprefixer** - CSS processing and browser compatibility

### Data Visualization

- **Recharts 3.6** - Composable charting library built on React components
- **Responsive Container** - Auto-scaling charts

### Data Processing

- **XLSX 0.18** - Excel file parsing and generation
- **Lodash 4.17** - Utility functions for data manipulation

### AI Integration

- **Google Gemini 2.0 Flash** - Advanced AI model for data analysis
- **React Markdown** - Markdown rendering for AI responses
- **Remark GFM** - GitHub Flavored Markdown support

### Development Tools

- **ESLint** - Code linting and quality
- **TypeScript Types** - Type definitions for better DX

---

## 🎨 Screenshots

> **Note**: Add your screenshots here after deployment

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Data Table

![Data Table](docs/screenshots/table-view.png)

### Charts

![Charts](docs/screenshots/charts.png)

### AI Assistant

![AI Chat](docs/screenshots/ai-chat.png)

---

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory (optional):

```env
VITE_APP_TITLE=RMG Analytics
VITE_GEMINI_API_KEY=your_api_key_here  # Optional: Pre-configure API key
```

### Tailwind Configuration

Customize colors, fonts, and more in `tailwind.config.js`:

```javascript
export default {
  theme: {
    extend: {
      colors: {
        primary: "#3b82f6",
        secondary: "#8b5cf6",
      },
    },
  },
};
```

---

## 📚 API Reference

### Google Gemini Integration

The platform uses the Gemini 2.0 Flash model with the following configuration:

- **Endpoint**: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent`
- **Temperature**: 0.2 (for factual accuracy)
- **Max Output Tokens**: 4000
- **Context Window**: Up to 1,000 rows of data

**Rate Limits (Free Tier):**

- 15 requests per minute
- 1 million tokens per minute
- 1,500 requests per day

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Commit your changes**
   ```bash
   git commit -m 'Add some amazing feature'
   ```
4. **Push to the branch**
   ```bash
   git push origin feature/amazing-feature
   ```
5. **Open a Pull Request**

### Development Guidelines

- Follow the existing code style
- Add comments for complex logic
- Test your changes thoroughly
- Update documentation as needed

---

## 🐛 Bug Reports & Feature Requests

Found a bug or have a feature idea? Please open an issue on GitHub!

**Bug Report Template:**

- Description of the bug
- Steps to reproduce
- Expected behavior
- Screenshots (if applicable)
- Browser and OS information

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [React Team](https://react.dev/) - For the amazing framework
- [Recharts](https://recharts.org/) - For beautiful charts
- [SheetJS](https://sheetjs.com/) - For Excel file handling
- [Google Gemini](https://ai.google.dev/) - For AI capabilities
- [Tailwind CSS](https://tailwindcss.com/) - For the styling system

---

## 📞 Contact & Support

- **GitHub Issues**: [Report bugs or request features](https://github.com/jambhaleanuj/rmg-analytics/issues)
- **Discussions**: [Join the conversation](https://github.com/jambhaleanuj/rmg-analytics/discussions)
- **Email**: your.email@example.com

---

## 🔮 Roadmap

- [ ] Database integration (PostgreSQL, MongoDB)
- [ ] User authentication and multi-user support
- [ ] Saved queries and favorite filters
- [ ] Scheduled reports and email notifications
- [ ] Custom dashboard templates
- [ ] Real-time collaboration features
- [ ] Mobile app (React Native)
- [ ] Additional chart types (Scatter, Heatmap, Gantt)
- [ ] Data validation rules
- [ ] API endpoints for external integration

---

## 📊 Project Stats

![GitHub stars](https://img.shields.io/github/stars/jambhaleanuj/rmg-analytics?style=social)
![GitHub forks](https://img.shields.io/github/forks/jambhaleanuj/rmg-analytics?style=social)
![GitHub watchers](https://img.shields.io/github/watchers/jambhaleanuj/rmg-analytics?style=social)

---

<div align="center">

**Made with ❤️ for Resource Management Groups**

⭐ Star this repo if you find it helpful!

</div>

---

## 🏷️ Keywords

`analytics` `excel` `data-visualization` `react` `vite` `tailwindcss` `ai` `gemini` `business-intelligence` `dashboard` `data-analysis` `charts` `spreadsheet` `resource-management` `recharts` `xlsx` `csv` `data-export` `filtering` `sorting` `search` `markdown` `responsive` `modern-ui` `open-source`
