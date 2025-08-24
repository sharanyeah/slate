# Overview

This is a Notion-inspired productivity hub web application built with Flask. The application provides a unified workspace with multiple productivity tools including a to-do list, Pomodoro timer, and calendar functionality. The interface features a collapsible sidebar navigation and implements a clean, modern design aesthetic similar to Notion's interface.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Single Page Application (SPA)**: Uses vanilla JavaScript with a class-based state management system (`AppState`) to handle client-side routing and data persistence
- **UI Framework**: Tailwind CSS for styling with custom Notion-inspired color scheme and typography using Inter font
- **Icon System**: Feather Icons for consistent iconography throughout the interface
- **Component Structure**: Modular JavaScript approach with separate concerns for different features (todos, calendar, Pomodoro timer)

## Backend Architecture
- **Web Framework**: Flask application with minimal server-side logic, primarily serving as a static file server
- **Session Management**: Flask sessions configured with environment-based secret key for development/production flexibility
- **Logging**: Debug-level logging enabled for development troubleshooting

## Data Storage
- **Client-Side Storage**: Local Storage API for persisting user data (todos, events, pages, settings)
- **State Management**: Centralized state management through `AppState` class with automatic save/load functionality
- **Data Structure**: JSON-based data persistence with error handling for storage operations

## Frontend Features
- **Responsive Sidebar**: Collapsible navigation with smooth animations and state persistence
- **Multiple Productivity Tools**: 
  - Todo list with CRUD operations
  - Pomodoro timer with work/break cycles
  - Calendar with event management
  - Page/note management system
- **Export Functionality**: PDF generation capabilities using jsPDF and html2canvas libraries

## Design Patterns
- **State Management Pattern**: Centralized application state with local storage synchronization
- **Module Pattern**: Feature-specific JavaScript modules for maintainable code organization
- **Observer Pattern**: Event-driven updates for UI state changes

# External Dependencies

## JavaScript Libraries
- **Tailwind CSS**: Utility-first CSS framework loaded via CDN
- **Feather Icons**: Icon library for consistent UI elements
- **jsPDF**: Client-side PDF generation library
- **html2canvas**: HTML to canvas conversion for PDF export functionality

## Python Dependencies
- **Flask**: Lightweight web framework for serving the application
- **Standard Library**: Uses `os` and `logging` modules for configuration and debugging

## Browser APIs
- **Local Storage API**: For client-side data persistence
- **DOM APIs**: For dynamic UI manipulation and event handling

## Development Dependencies
- **Environment Variables**: `SESSION_SECRET` for Flask session configuration
- **Static File Serving**: Flask's built-in static file serving for CSS and JavaScript assets

The application is designed to run entirely in the browser after initial page load, with the Flask backend serving as a minimal static file server. All productivity features and data management happen client-side, making it suitable for offline use once loaded.