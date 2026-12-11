# Smart Trip & Itinerary Planner

A React-based trip planning application that helps users organize activities, manage daily schedules, track expenses, and control their travel budget through an interactive itinerary board.

## 1. Project Overview

Smart Trip & Itinerary Planner is an offline-first single-page application developed using React and Vite. It provides an interactive workspace where users can organize trips into day columns, manage activities, monitor expenses, and rearrange their itinerary.

The application focuses on responsive interactions, data persistence, performance optimization, and accessible user interface components.

## 2. Technologies Used

- React
- JavaScript
- Vite
- Tailwind CSS
- React Context API
- useReducer
- React Hooks
- Mock Service Worker (MSW)
- LocalStorage
- React Virtuoso
- ESLint
- Prettier

## 3. Installation & Setup

Make sure Node.js and npm are installed.

Clone or download the project, then open its directory in the terminal.

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

## 4. Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server. |
| `npm run build` | Creates the production build. |
| `npm run lint` | Checks the project for ESLint issues. |
| `npm run preview` | Previews the production build locally. |

## 5. Seeding Test Data

The project includes a data-seeding script to generate more than 500 activities for testing application performance and list virtualization.

After starting the development server:

1. Open the application in your browser.
2. Open Developer Tools using F12.
3. Navigate to the Console tab.
4. Execute:

```javascript
const { seedData } = await import('/scripts/seedData.js')
seedData()
```

5. Refresh the page to load the generated activities.

The script adds activities to the existing active days and stores the updated trip data in LocalStorage.

## 6. Architecture & Engineering Trade-offs

The application follows a component-based architecture that separates responsibilities and makes the interface easier to maintain. The main workspace is divided into reusable components such as `ItineraryBoard`, `DayColumn`, and `ActivityCard`. Each component handles a specific part of the interface. For example, ItineraryBoard organizes the overall itinerary, DayColumn displays the activities belonging to a specific day, and ActivityCard displays individual activity information. ActivityDetailModal is responsible for viewing and editing activity details, while other components handle confirmations, notifications, and conflict resolution. This structure avoids putting the entire interface inside one large component.

Global application data is managed using React Context and useReducer. The TripProvider makes shared trip data available to different components, while the reducer handles state changes through specific actions. This approach keeps updates organized and predictable. A possible trade-off is that a shared context can cause unnecessary updates if many components depend on the same state. To reduce rendering work, the application also uses memoization and stable callbacks where appropriate.

LocalStorage is used to preserve trip information between browser sessions and support offline access. This provides a simple way to keep the user's data without requiring a real backend database. However, LocalStorage has storage and synchronization limitations compared with a database or IndexedDB. The application also uses URLSearchParams to synchronize search queries and category filters with the browser URL. This allows the current filtered view to remain available after refreshing or sharing the URL. Temporary interface states, such as modal visibility and form inputs, are managed separately using local component state.

For network operations, Mock Service Worker simulates API behavior during development. Optimistic updates allow the interface to respond immediately instead of waiting for a server response. When a request fails with an HTTP 500 error, the application can restore the previous state and display an error notification. HTTP 409 responses are handled through a conflict resolution interface, allowing the user to choose between the local version and the server version. This approach makes it possible to test network failures and synchronization behavior without depending on a real backend.

Performance is another important consideration. React.memo, useMemo, and useCallback help reduce unnecessary rendering and repeated calculations. React Virtuoso is used to improve rendering efficiency when a day contains many activities by rendering only the visible items. Lazy loading is also used for selected modal components to support code splitting and avoid loading every component immediately when the application starts.

One important debugging challenge involved testing the application with a large activity dataset. The dashboard initially displayed a different activity count than expected. This required checking the seeding process and the way activities were counted across active days. The seed script was adjusted to generate more than 500 activities and distribute them across the available days. Testing with this dataset also helped verify the behavior of the activity list and virtualization.

Overall, the architecture balances simplicity, maintainability, offline support, and performance while meeting the main requirements of an interactive trip planning application.

## 7. Project Validation

The project includes ESLint checks and a production build process to help identify code issues before submission. Accessibility and performance checks are documented in the `docs` folder.