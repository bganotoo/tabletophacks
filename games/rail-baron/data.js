/** Rail Baron reference tables: destination rolls and the payoff chart.
 *
 *  Source: the owner's spreadsheet, checked cell by cell against five other
 *  transcriptions and a scan of the printed 1977 Avalon Hill chart. Five payoff
 *  cells were corrected; docs/superpowers/specs/2026-12-29-rail-baron-design.md
 *  lists them. Odd-looking values such as Atlanta–Casper (25.5) are really
 *  printed that way, so do not "fix" them. */

/** Cities by region, both in the printed chart's order. */
export const REGIONS = {
  Northeast: ['Albany', 'Baltimore', 'Boston', 'Buffalo', 'New York', 'Philadelphia', 'Pittsburgh', 'Portland, ME', 'Washington'],
  Southeast: ['Atlanta', 'Charleston', 'Charlotte', 'Chattanooga', 'Jacksonville', 'Knoxville', 'Miami', 'Mobile', 'Norfolk', 'Richmond', 'Tampa'],
  'North Central': ['Chicago', 'Cincinnati', 'Cleveland', 'Columbus', 'Detroit', 'Indianapolis', 'Milwaukee', 'St. Louis'],
  'South Central': ['Birmingham', 'Dallas', 'Fort Worth', 'Houston', 'Little Rock', 'Louisville', 'Memphis', 'Nashville', 'New Orleans', 'San Antonio', 'Shreveport'],
  Plains: ['Denver', 'Des Moines', 'Fargo', 'Kansas City', 'Minneapolis', 'Oklahoma City', 'Omaha', 'Pueblo', 'St. Paul'],
  Northwest: ['Billings', 'Butte', 'Casper', 'Pocatello', 'Portland, OR', 'Rapid City', 'Salt Lake City', 'Seattle', 'Spokane'],
  Southwest: ['El Paso', 'Las Vegas', 'Los Angeles', 'Oakland', 'Phoenix', 'Reno', 'Sacramento', 'San Diego', 'San Francisco', 'Tucumcari'],
};

/** Every table lists the results for white-dice totals 2 through 12, in order. */
export const REGION_TABLE = {
  odd: ['Plains', 'Southeast', 'Southeast', 'Southeast', 'North Central', 'North Central', 'Northeast', 'Northeast', 'Northeast', 'Northeast', 'Northeast'],
  even: ['Southwest', 'South Central', 'South Central', 'South Central', 'Southwest', 'Southwest', 'Plains', 'Northwest', 'Northwest', 'Plains', 'Northwest'],
};

export const CITY_TABLES = {
  Northeast: {
    odd: ['New York', 'New York', 'New York', 'Albany', 'Boston', 'Buffalo', 'Boston', 'Portland, ME', 'New York', 'New York', 'New York'],
    even: ['New York', 'Washington', 'Pittsburgh', 'Pittsburgh', 'Philadelphia', 'Washington', 'Philadelphia', 'Baltimore', 'Baltimore', 'Baltimore', 'New York'],
  },
  Southeast: {
    odd: ['Charlotte', 'Charlotte', 'Chattanooga', 'Atlanta', 'Atlanta', 'Atlanta', 'Richmond', 'Knoxville', 'Mobile', 'Knoxville', 'Mobile'],
    even: ['Norfolk', 'Norfolk', 'Norfolk', 'Charleston', 'Miami', 'Jacksonville', 'Miami', 'Tampa', 'Tampa', 'Mobile', 'Norfolk'],
  },
  'North Central': {
    odd: ['Cleveland', 'Cleveland', 'Cleveland', 'Cleveland', 'Detroit', 'Detroit', 'Indianapolis', 'Milwaukee', 'Milwaukee', 'Chicago', 'Milwaukee'],
    even: ['Cincinnati', 'Chicago', 'Cincinnati', 'Cincinnati', 'Columbus', 'Chicago', 'Chicago', 'St. Louis', 'St. Louis', 'St. Louis', 'Chicago'],
  },
  'South Central': {
    odd: ['Memphis', 'Memphis', 'Memphis', 'Little Rock', 'New Orleans', 'Birmingham', 'Louisville', 'Nashville', 'Nashville', 'Louisville', 'Memphis'],
    even: ['Shreveport', 'Shreveport', 'Dallas', 'New Orleans', 'Dallas', 'San Antonio', 'Houston', 'Houston', 'Fort Worth', 'Fort Worth', 'Fort Worth'],
  },
  Plains: {
    odd: ['Kansas City', 'Kansas City', 'Denver', 'Denver', 'Denver', 'Kansas City', 'Kansas City', 'Kansas City', 'Pueblo', 'Pueblo', 'Oklahoma City'],
    even: ['Oklahoma City', 'St. Paul', 'Minneapolis', 'St. Paul', 'Minneapolis', 'Oklahoma City', 'Des Moines', 'Omaha', 'Omaha', 'Fargo', 'Fargo'],
  },
  Northwest: {
    odd: ['Spokane', 'Spokane', 'Seattle', 'Seattle', 'Seattle', 'Seattle', 'Rapid City', 'Casper', 'Billings', 'Billings', 'Spokane'],
    even: ['Spokane', 'Salt Lake City', 'Salt Lake City', 'Salt Lake City', 'Portland, OR', 'Portland, OR', 'Portland, OR', 'Pocatello', 'Butte', 'Butte', 'Portland, OR'],
  },
  Southwest: {
    odd: ['San Diego', 'San Diego', 'Reno', 'San Diego', 'Sacramento', 'Las Vegas', 'Phoenix', 'El Paso', 'Tucumcari', 'Phoenix', 'Phoenix'],
    even: ['Los Angeles', 'Oakland', 'Oakland', 'Oakland', 'Los Angeles', 'Los Angeles', 'Los Angeles', 'San Francisco', 'San Francisco', 'San Francisco', 'San Francisco'],
  },
};

/** Lower triangle of the payoff chart, in thousands of dollars. Row n holds city n
 *  against cities 0 through n - 1, counting in REGIONS order. */
export const PAYOFF_ROWS = [
  [], // Albany
  [3.5], // Baltimore
  [2, 4], // Boston
  [3, 4, 5], // Buffalo
  [1.5, 2, 2.5, 4], // New York
  [2.5, 1, 3, 4, 1], // Philadelphia
  [5.5, 3.5, 6.5, 2.5, 4.5, 3.5], // Pittsburgh
  [3, 5.5, 1, 6, 3.5, 4.5, 8], // Portland, ME
  [3.5, 0.5, 4.5, 4.5, 2, 1.5, 3, 5.5], // Washington
  [10, 7, 11, 9.5, 8.5, 7.5, 8, 12, 6.5], // Atlanta
  [9.5, 5.5, 9.5, 9.5, 7.5, 8, 8, 11, 5, 3], // Charleston
  [7.5, 4, 8.5, 8, 6, 5, 6, 9.5, 4, 2.5, 2.5], // Charlotte
  [10, 6.5, 11.5, 8, 8.5, 7.5, 7, 12, 6, 1.5, 4.5, 4], // Chattanooga
  [11, 8, 12, 12, 10, 9, 10.5, 13, 6, 3.5, 2.5, 4, 5], // Jacksonville
  [8.5, 5.5, 9.5, 7.5, 7.5, 6.5, 6, 10.5, 5, 2, 4, 2.5, 1, 5.5], // Knoxville
  [15, 11.5, 16, 15.5, 13.5, 12.5, 14, 17, 11, 7, 6, 7.5, 8.5, 3, 9], // Miami
  [13.5, 10.5, 14.5, 12, 12, 11, 10.5, 14.5, 10, 3.5, 6, 6, 5, 4, 5.5, 8.5], // Mobile
  [6, 2.5, 7, 6.5, 4.5, 3.5, 5, 8, 2.5, 5.5, 4.5, 4, 6.5, 6, 5.5, 9.5, 9.5], // Norfolk
  [5, 1.5, 5.5, 5.5, 3.5, 2.5, 4, 7, 1, 6, 4, 3.5, 6, 6.5, 5, 10, 9.5, 1], // Richmond
  [13.5, 10, 14, 14, 12, 11, 12.5, 15, 9.5, 5.5, 4.5, 6, 2, 2, 7, 2, 6.5, 8, 8.5], // Tampa
  [8, 8, 10, 5, 9, 8, 4.5, 11.5, 7.5, 7.5, 10, 8.5, 6, 11, 5.5, 14.5, 8.5, 9.5, 8.5, 12.5], // Chicago
  [7, 6, 9.5, 4.5, 7.5, 6.5, 3, 10.5, 5.5, 5, 7, 5.5, 3.5, 8.5, 3, 12, 7.5, 7, 6, 10, 3], // Cincinnati
  [5, 4.5, 7, 2, 5.5, 5, 1.5, 8, 4.5, 7.5, 9.5, 6.5, 6, 11, 5.5, 14.5, 10, 6.5, 5.5, 12.5, 3.5, 2.5], // Cleveland
  [6, 5, 8, 3, 6.5, 5.5, 2, 9.5, 5, 6, 8.5, 6, 4.5, 9.5, 4, 13, 8, 7, 5.5, 11.5, 3.5, 1, 1.5], // Columbus
  [5.5, 6, 7.5, 2.5, 6.5, 6.5, 3, 8.5, 6, 7.5, 10, 8, 6, 11, 5, 14.5, 10, 8, 7, 12.5, 2.5, 2.5, 1.5, 2], // Detroit
  [7.5, 7, 9.5, 4.5, 8, 7, 3.5, 10.5, 6.5, 6, 8, 6.5, 4.5, 9.5, 4, 13, 8, 8, 7, 11, 2, 1, 3, 1.5, 3], // Indianapolis
  [9, 8, 11, 6, 10, 9, 5.5, 12, 8.5, 8, 11, 9.5, 7, 11.5, 6.5, 15.5, 9, 10.5, 9.5, 13.5, 1, 3.5, 4, 4, 3.5, 2.5], // Milwaukee
  [10, 9, 12, 7, 10.5, 9.5, 6, 13, 9, 6, 9, 8, 4.5, 9, 5.5, 13, 6.5, 10, 9, 11, 3, 3.5, 5, 4, 5, 2.5, 3.5], // St. Louis
  [11, 8, 12, 9, 10, 9, 8, 13.5, 7.5, 1.5, 5, 4, 1.5, 4.5, 2.5, 8, 3, 7, 7.5, 6, 6.5, 5, 7.5, 6, 7.5, 5, 7.5, 5], // Birmingham
  [17, 14.5, 18.5, 14, 16, 15.5, 13, 19.5, 14, 8, 11.5, 11, 9, 11, 9, 14.5, 6, 14, 14, 12.5, 9.5, 9.5, 12.5, 11, 12, 9.5, 10.5, 7, 6.5], // Dallas
  [17, 14.5, 19.5, 14, 16.5, 15.5, 13, 20.5, 14, 8, 11.5, 11, 9, 11, 9, 14.5, 6, 14, 14, 12.5, 9.5, 9.5, 12.5, 11, 12, 9.5, 10.5, 7, 6.5, 0.5], // Fort Worth
  [18.5, 15, 19.5, 15.5, 17, 16, 14.5, 20.5, 15, 8.5, 11.5, 11, 8.5, 9.5, 9.5, 13.5, 5, 14.5, 14.5, 11.5, 12, 12.5, 13.5, 13, 13.5, 11, 11, 9, 7, 2.5, 2.5], // Houston
  [13.5, 11, 15, 10.5, 13, 12, 9.5, 18, 10.5, 5.5, 8.5, 8.5, 5.5, 8, 5.5, 11.5, 5, 11, 10.5, 9.5, 6.5, 6.5, 9, 6.5, 9, 5, 7.5, 3.5, 4, 3.5, 4, 4.5], // Little Rock
  [8.5, 7, 10.5, 5.5, 8.5, 8, 4.5, 11.5, 6.5, 4.5, 7, 5.5, 3, 8, 3, 12, 5.5, 8, 7, 10, 3, 1, 3.5, 2.5, 3.5, 1, 4, 2.5, 4, 8.5, 8.5, 10, 5], // Louisville
  [12.5, 9.5, 14, 9.5, 11.5, 10.5, 8, 15, 9.5, 4, 7.5, 7, 4, 7, 4, 10.5, 3.5, 9.5, 9, 8.5, 5.5, 5, 7, 6, 7.5, 5, 6, 3, 2.5, 9, 9, 6, 1.5, 4], // Memphis
  [10.5, 7.5, 12, 7.5, 9.5, 8.5, 6, 13, 7, 3, 6, 5, 1.5, 6.5, 2, 10, 5, 8, 7, 8, 4.5, 3, 5.5, 4, 5.5, 3, 5.5, 3, 2, 7, 7, 8.5, 3.5, 2, 2.5], // Nashville
  [15, 11.5, 15.5, 13, 13.5, 12.5, 11.5, 16.5, 11, 5, 7.5, 7.5, 6.5, 6, 6, 10, 1.5, 10, 10.5, 8, 9, 8.5, 11, 9.5, 11, 8.5, 10, 7, 3.5, 5, 5, 3.5, 4.5, 7.5, 4, 5.5], // New Orleans
  [19.5, 17, 21, 16.5, 19, 18, 15.5, 22.5, 17, 10.5, 13.5, 13.5, 10.5, 12, 11.5, 15.5, 7, 16, 16.5, 13.5, 12, 12.5, 14.5, 13.5, 14, 11.5, 13, 9, 9.5, 2.5, 2.5, 2, 6, 11.5, 7.5, 10, 5.5], // San Antonio
  [16, 12.5, 16.5, 14, 15.5, 13.5, 12, 18, 12, 6.5, 9.5, 9, 7, 9, 8, 12.5, 4.5, 12, 12, 11, 8.5, 8.5, 11, 11.5, 10.5, 9, 8.5, 8.5, 4.5, 2, 2, 2.5, 2, 8, 4, 6.5, 3, 5], // Shreveport
  [18.5, 18, 20.5, 15.5, 19.5, 18.5, 15, 21.5, 18, 15.5, 18.5, 18, 14, 18, 14.5, 22, 15, 19, 18.5, 20, 10.5, 12.5, 13.5, 13, 13, 11.5, 10.5, 9, 13.5, 8.5, 8.5, 11, 11, 12, 11, 12.5, 13.5, 11, 10], // Denver
  [12, 11.5, 14, 9, 12.5, 11.5, 8.5, 15, 11, 9.5, 13, 11.5, 8, 13, 9, 16.5, 10, 13, 12, 14.5, 3.5, 6.5, 7, 7, 6.5, 5.5, 3.5, 3.5, 8, 7.5, 7.5, 10, 7, 6, 6.5, 6.5, 10.5, 10, 8, 7], // Des Moines
  [14.5, 14.5, 16.5, 11.5, 15.5, 14.5, 11, 17.5, 14, 13.5, 16.5, 15, 12.5, 17, 12, 21, 14.5, 16, 15, 19, 6.5, 9, 10, 9.5, 9, 8, 5.5, 8, 13, 12.5, 12.5, 15, 12, 9.5, 11, 11, 15, 15, 13, 11.5, 5], // Fargo
  [12.5, 12, 14.5, 9.5, 13.5, 12, 9, 16, 11.5, 9, 12, 11, 7.5, 11.5, 8, 15.5, 8.5, 13, 12, 13.5, 4.5, 6, 8, 6.5, 7, 5, 5.5, 3, 7.5, 5, 5, 8, 5, 5.5, 5, 6, 8.5, 8, 5.5, 6.5, 2, 7], // Kansas City
  [12.5, 12, 14, 9, 13, 12, 8.5, 15.5, 11.5, 11.5, 14, 12.5, 10, 15, 9.5, 18.5, 12.5, 13.5, 12.5, 16.5, 4, 7, 7.5, 7.5, 6.5, 6, 3.5, 5.5, 10.5, 10, 10, 12.5, 9.5, 7, 9, 8.5, 12.5, 12.5, 8, 9, 2.5, 2.5, 5], // Minneapolis
  [15.5, 14.5, 17.5, 12.5, 16, 15, 11.5, 18.5, 14, 9, 12, 11.5, 9, 12, 9, 15.5, 8, 15, 14, 13.5, 8, 9, 10.5, 10, 10.5, 7.5, 8.5, 5.5, 7.5, 2.5, 2.5, 5, 3.5, 8.5, 5, 7.5, 7.5, 5, 10.5, 7.5, 5.5, 10.5, 3.5, 8], // Oklahoma City
  [13, 13, 15, 10, 14, 13, 9.5, 16, 12.5, 10, 13.5, 12.5, 9, 13.5, 9.5, 17, 10.5, 14, 13.5, 15, 5, 7.5, 8.5, 8, 7.5, 6.5, 5, 4, 9, 7, 7, 9.5, 7, 7, 6.5, 7.5, 10.5, 10, 7.5, 5.5, 1.5, 6, 2, 3.5, 5.5], // Omaha
  [18.5, 18, 21, 15.5, 19.5, 18.5, 15, 22, 18, 15, 18.5, 18, 14, 18, 14.5, 21.5, 14, 19, 18.5, 20, 10.5, 12.5, 13.5, 13, 13, 11.5, 11.5, 9, 13.5, 7.5, 7.5, 10, 10, 12, 11, 12.5, 13.5, 9.5, 10, 1, 7, 12.5, 6, 9.5, 7, 5.5], // Pueblo
  [12, 12, 14, 9, 13, 12, 8.5, 15.5, 11.5, 11.5, 14, 12.5, 10, 15, 9.5, 18.5, 12.5, 13.5, 12.5, 16.5, 4, 7, 7.5, 7.5, 6.5, 6, 3.5, 5.5, 10.5, 10, 10, 12.5, 9.5, 7, 9, 8.5, 12.5, 12.5, 10.5, 9, 2.5, 2.5, 5, 0, 8, 3.5, 9.5], // St. Paul
  [21, 21, 23, 18, 22, 21, 17.5, 24, 20.5, 19, 22.5, 21, 18, 22.5, 18.5, 26, 19, 22, 21.5, 24, 13, 15.5, 16, 16, 15.5, 14.5, 12, 13, 18, 15, 15, 17.5, 15.5, 16, 15.5, 16.5, 19, 17.5, 16, 6.5, 10.5, 6.5, 10.5, 9, 14, 9, 7.5, 9], // Billings
  [23.5, 23, 25.5, 20.5, 24, 23.5, 20, 26.5, 22.5, 21.5, 26, 17.5, 14, 24.5, 21, 28.5, 21, 25, 23.5, 26.5, 15, 18, 18.5, 18.5, 18, 17, 14.5, 15.5, 20, 17.5, 17.5, 20, 18, 18, 17.5, 18.5, 21.5, 19.5, 18.5, 9, 14, 9, 13, 11, 16.5, 11.5, 10, 11, 2.5], // Butte
  [18, 18, 20, 15, 19, 18, 14.5, 21.5, 17.5, 25.5, 19, 17.5, 14, 18.5, 14.5, 22, 15.5, 19, 18.5, 15, 10, 12.5, 13.5, 13, 12.5, 11.5, 10, 10, 14, 11.5, 11.5, 14.5, 11.5, 12, 12, 12.5, 15.5, 14, 12.5, 3.5, 6.5, 7.5, 7, 8, 10.5, 5, 4.5, 8, 3.5, 5.5], // Casper
  [23.5, 23.5, 25.5, 20.5, 24.5, 23.5, 20, 27, 23, 21, 24, 23, 21.5, 23.5, 20.5, 27.5, 22.5, 24.5, 24, 25.5, 15, 18, 19, 18.5, 18, 17, 15.5, 14.5, 20.5, 15, 15, 17.5, 16, 17.5, 17, 19, 18.5, 17.5, 15.5, 6, 12, 13.5, 12.5, 13.5, 12.5, 10.5, 7.5, 13.5, 5, 2.5, 7.5], // Pocatello
  [30, 30.5, 32, 27, 31, 30, 26.5, 33.5, 30, 28, 31, 30.5, 26.5, 31.5, 27.5, 35, 28.5, 32, 31, 33, 22, 24.5, 25.5, 25.5, 25, 24.5, 21.5, 22, 26.5, 22.5, 22.5, 25, 24.5, 24.5, 25, 25, 27.5, 25, 24, 13.5, 19, 16, 19.5, 18, 21.5, 17.5, 14.5, 18, 9.5, 7, 13, 7], // Portland, OR
  [17, 17, 20.5, 14, 18, 17, 13.5, 21.5, 18, 16, 19, 18, 14.5, 19, 15, 22.5, 16, 19.5, 19, 20.5, 9, 12, 12.5, 13.5, 13, 11, 9, 9.5, 14.5, 12.5, 12.5, 15.5, 12.5, 12.5, 12.5, 13, 15.5, 15, 13, 5.5, 7, 4.5, 7.5, 5, 9, 5.5, 6.5, 5, 5, 7.5, 3, 10, 14.5], // Rapid City
  [23.5, 23, 25.5, 20.5, 24, 23.5, 20, 26.5, 23, 20.5, 23.5, 22.5, 20.5, 23.5, 20, 27, 19.5, 24.5, 23.5, 25, 15, 18, 18.5, 18, 18, 17, 15, 14.5, 19, 13.5, 13.5, 16, 16, 17, 16.5, 19, 18.5, 16, 15, 5.5, 11.5, 13, 12, 13.5, 12.5, 10.5, 6.5, 13.5, 6.5, 4.5, 7.5, 1.5, 9, 9.5], // Salt Lake City
  [31.5, 29.5, 31.5, 26.5, 30.5, 29.5, 26, 32.5, 29, 28, 31.5, 30, 27, 31.5, 27, 35, 28, 31, 30, 33, 21.5, 24, 25, 25, 24, 23, 21, 22, 27, 24, 24, 26.5, 26.5, 25, 24.5, 25.5, 29, 26.5, 26, 15.5, 19.5, 15, 19.5, 17.5, 23, 18, 16, 17.5, 9, 6.5, 12.5, 9, 2, 14, 10.5], // Seattle
  [26.5, 26.5, 28.5, 23.5, 27.5, 26.5, 23, 29.5, 26, 28, 28, 27, 18.5, 28, 24, 32, 25, 28, 27, 30, 18.5, 21, 21.5, 21.5, 21, 20, 18, 19, 24, 21, 21, 23.5, 23, 22, 21.5, 22.5, 26, 23.5, 22.5, 12.5, 16.5, 12, 16.5, 14.5, 20, 15, 13, 14.5, 6, 3.5, 9, 6, 3.5, 11, 8, 3], // Spokane
  [22, 21, 24, 19, 23, 22, 18.5, 25.5, 20.5, 14.5, 19, 17.5, 15.5, 17.5, 15.5, 21.5, 13, 21, 20.5, 19.5, 14, 15.5, 17.5, 17, 16.5, 15, 14.5, 12, 13, 6.5, 6.5, 8.5, 10, 15, 11.5, 13.5, 11.5, 6, 8.5, 7.5, 11.5, 16.5, 9.5, 14, 7, 11.5, 6, 14, 14, 16, 9.5, 13.5, 20, 13, 12.5, 22, 20], // El Paso
  [28, 27.5, 30, 25, 28, 28, 24.5, 26, 27.5, 23, 26.5, 26, 24, 26, 24.5, 30, 21.5, 29, 28, 28.5, 19.5, 22.5, 23, 22.5, 22.5, 21.5, 19.5, 19, 23.5, 16, 16, 17, 19, 21.5, 21, 22, 20, 14.5, 17, 10, 16, 17.5, 16.5, 18, 15.5, 15, 11, 18, 11, 9, 12, 6, 13.5, 14, 4.5, 15, 17, 13], // Las Vegas
  [30.5, 29, 32.5, 27.5, 31, 30, 26.5, 33.5, 29, 23, 26, 25.5, 23.5, 26, 23.5, 29.5, 21, 29.5, 28.5, 27.5, 22.5, 23.5, 25.5, 24, 25, 22.5, 22.5, 20.5, 21, 14.5, 14.5, 16.5, 18.5, 23, 19.5, 22, 19.5, 14.5, 16.5, 13.5, 19.5, 21, 17.5, 21.5, 15, 18, 13.5, 21.5, 14.5, 12, 15, 9, 12, 17.5, 8, 13.5, 15.5, 8, 3], // Los Angeles
  [31, 30.5, 33, 28, 31.5, 31, 27.5, 34, 30.5, 27, 30.5, 30, 27, 30, 27, 33.5, 26, 32, 31, 31.5, 22.5, 25.5, 26, 26.5, 25.5, 24.5, 22.5, 22, 25.5, 19.5, 19.5, 21, 21.5, 24.5, 23, 25.5, 24.5, 19, 21.5, 13.5, 19, 20.5, 19.5, 21, 18, 17.5, 14, 21, 14, 12, 15, 9, 7, 17.5, 8, 9, 11, 13, 6.5, 4.5], // Oakland
  [27.5, 27, 29.5, 24.5, 28, 27, 23.5, 30.5, 26.5, 19, 22.5, 24, 19, 22, 21.5, 26, 17.5, 26.5, 26.5, 24, 19.5, 21, 22.5, 21.5, 22, 20, 19.5, 18, 17.5, 11, 11, 13, 16, 22.5, 17.5, 19.5, 16, 10.5, 13, 10.5, 17, 22, 15, 19.5, 12.5, 16, 9.5, 19.5, 19, 16.5, 14, 14, 16, 16, 12, 18, 20, 4.5, 7.5, 4.5, 9], // Phoenix
  [25.5, 28.5, 30.5, 25.5, 29.5, 28.5, 25, 31.5, 28, 26, 29.5, 27.5, 24.5, 27.5, 25, 33, 25, 28.5, 28, 31, 20, 23, 23.5, 23.5, 23, 22, 20.5, 20.5, 23, 19, 19, 22, 21.5, 22.5, 20.5, 23, 22, 20, 21, 11.5, 17, 15, 17.5, 19, 16, 15.5, 12, 19, 12, 9.5, 12.5, 7, 7.5, 15.5, 5.5, 9.5, 11, 10.5, 8, 6, 2.5, 10.5], // Reno
  [27, 30, 32, 27, 31, 30, 26.5, 33.5, 29.5, 27, 31, 29, 26, 29, 26.5, 33.5, 26, 31, 30.5, 31.5, 22, 24.5, 25, 25, 24.5, 23.5, 22, 21, 24, 19.5, 19.5, 21, 21.5, 24, 22, 24.5, 23.5, 19, 21.5, 13, 18, 20, 19, 20.5, 17.5, 17, 13.5, 20.5, 13.5, 11, 14, 8.5, 6.5, 17, 7, 8.5, 10, 12, 6.5, 5, 1, 9, 1.5], // Sacramento
  [31.5, 28.5, 32.5, 27, 30.5, 29.5, 26, 33.5, 28.5, 22.5, 26, 25.5, 23.5, 25.5, 23.5, 29, 21, 28, 28.5, 27, 22, 23.5, 25, 24, 24.5, 22.5, 23, 20, 21, 14.5, 14.5, 16, 18, 22.5, 19, 21.5, 19.5, 17, 16.5, 14.5, 20.5, 22, 17.5, 22.5, 14.5, 19, 13.5, 22.5, 15.5, 13, 16.5, 11, 13, 18.5, 9, 15, 17, 8, 4.5, 1.5, 6, 4, 8.5, 6.5], // San Diego
  [31, 30.5, 33, 28, 31.5, 31, 27.5, 34, 30.5, 27, 30.5, 30, 27, 30, 27, 33.5, 26, 32, 31, 31.5, 22.5, 25.5, 26, 26.5, 25.5, 24.5, 22.5, 22, 25.5, 19.5, 19.5, 21, 21.5, 24.5, 23, 25.5, 24.5, 19, 21.5, 13.5, 19, 20.5, 19.5, 21, 18, 17.5, 14, 21, 14, 12, 15, 9, 7, 17.5, 8, 9, 11, 13, 6.5, 4.5, 0, 9, 2.5, 1, 6], // San Francisco
  [18.5, 18.5, 21, 16.5, 20, 19, 15.5, 22, 18, 13, 16, 15.5, 13, 16, 13, 19.5, 11.5, 18.5, 18, 17.5, 11, 12.5, 14.5, 14, 14, 11.5, 11, 9.5, 11.5, 5, 5, 8, 7.5, 12, 8.5, 11, 10, 7, 6.5, 4.5, 9, 14, 6.5, 11.5, 4, 8.5, 3.5, 11, 11, 13.5, 8, 11, 18.5, 11, 9.5, 20.5, 17.5, 3.5, 9.5, 11.5, 14.5, 8.5, 15.5, 14.5, 11, 14.5], // Tucumcari
];

/** Where the corrected chart, as printed in the Boxcars reprint, differs from the
 *  1977 one above: [city, city, thousands of dollars]. Two independent
 *  transcriptions agree on all of these but San Diego-Tucumcari; see the design doc. */
export const CORRECTIONS = [
  ['Washington', 'Jacksonville', 7.5],
  ['Jacksonville', 'Miami', 3.5],
  ['Chattanooga', 'Tampa', 6.5],
  ['Baltimore', 'Detroit', 6.5],
  ['Cincinnati', 'Houston', 11],
  ['Columbus', 'Houston', 12],
  ['Cleveland', 'Memphis', 7.5],
  ['Albany', 'Minneapolis', 12],
  ['Shreveport', 'Minneapolis', 10.5],
  ['Shreveport', 'Oklahoma City', 4],
  ['Atlanta', 'Casper', 15.5],
  ['Tampa', 'Casper', 20],
  ['Chicago', 'Pocatello', 15.5],
  ['Albany', 'Seattle', 29.5],
  ['New York', 'Las Vegas', 28.5],
  ['Fargo', 'Reno', 18],
  ['Rapid City', 'Tucumcari', 10],
  // The 1977 chart underpays almost every San Diego trip.
  ['Albany', 'San Diego', 32],
  ['Baltimore', 'San Diego', 30.5],
  ['Boston', 'San Diego', 34],
  ['Buffalo', 'San Diego', 29],
  ['New York', 'San Diego', 32.5],
  ['Philadelphia', 'San Diego', 31.5],
  ['Pittsburgh', 'San Diego', 28],
  ['Portland, ME', 'San Diego', 35],
  ['Washington', 'San Diego', 30.5],
  ['Atlanta', 'San Diego', 24.5],
  ['Charleston', 'San Diego', 27.5],
  ['Charlotte', 'San Diego', 27],
  ['Chattanooga', 'San Diego', 25],
  ['Jacksonville', 'San Diego', 27.5],
  ['Knoxville', 'San Diego', 25],
  ['Miami', 'San Diego', 31],
  ['Mobile', 'San Diego', 22.5],
  ['Norfolk', 'San Diego', 31],
  ['Richmond', 'San Diego', 30],
  ['Tampa', 'San Diego', 29],
  ['Chicago', 'San Diego', 24],
  ['Cincinnati', 'San Diego', 25],
  ['Cleveland', 'San Diego', 27],
  ['Columbus', 'San Diego', 25.5],
  ['Detroit', 'San Diego', 26],
  ['Indianapolis', 'San Diego', 24],
  ['Milwaukee', 'San Diego', 24],
  ['St. Louis', 'San Diego', 22],
  ['Birmingham', 'San Diego', 22.5],
  ['Dallas', 'San Diego', 16],
  ['Fort Worth', 'San Diego', 16],
  ['Houston', 'San Diego', 18],
  ['Little Rock', 'San Diego', 20],
  ['Louisville', 'San Diego', 24.5],
  ['Memphis', 'San Diego', 21],
  ['Nashville', 'San Diego', 23.5],
  ['New Orleans', 'San Diego', 21],
  ['San Antonio', 'San Diego', 16],
  ['Shreveport', 'San Diego', 18],
  ['Denver', 'San Diego', 15],
  ['Des Moines', 'San Diego', 21],
  ['Fargo', 'San Diego', 22.5],
  ['Kansas City', 'San Diego', 19],
  ['Minneapolis', 'San Diego', 23],
  ['Oklahoma City', 'San Diego', 16.5],
  ['Omaha', 'San Diego', 19.5],
  ['St. Paul', 'San Diego', 23],
  ['Billings', 'San Diego', 16],
  ['Butte', 'San Diego', 13.5],
  ['Pocatello', 'San Diego', 10.5],
  ['Portland, OR', 'San Diego', 13.5],
  ['Rapid City', 'San Diego', 19],
  ['Salt Lake City', 'San Diego', 9.5],
  ['El Paso', 'San Diego', 9.5],
  ['Phoenix', 'San Diego', 6],
  ['San Diego', 'Tucumcari', 13],
];
