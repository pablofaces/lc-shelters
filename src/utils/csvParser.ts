import Papa from 'papaparse';

export interface CSVUserRow {
  'Council Name': string;
  'Mr / Ms / Etc.'?: string;
  'Title'?: string;
  'Name': string;
  'Surname': string;
  'Designation': string;
  'E-Mail Address': string;
}

export interface ParsedUserRow {
  councilName: string;
  title: string;
  firstName: string;
  lastName: string;
  designation: string;
  email: string;
}

export interface CSVParseResult {
  success: boolean;
  data: ParsedUserRow[];
  errors: CSVParseError[];
  meta: {
    totalRows: number;
    validRows: number;
    errorRows: number;
  };
}

export interface CSVParseError {
  row: number;
  field?: string;
  message: string;
  value?: string;
}

export class CSVParser {
  /**
   * Parse CSV file content and validate user data
   */
  static parseUserCSV(csvContent: string): CSVParseResult {
    const errors: CSVParseError[] = [];
    const validData: ParsedUserRow[] = [];

    try {
      const parseResult = Papa.parse(csvContent, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header: string) => header.trim(),
        transform: (value: string) => value?.trim() || '',
      });

      if (parseResult.errors.length > 0) {
        // Handle parsing errors
        parseResult.errors.forEach(error => {
          errors.push({
            row: error.row || 0,
            message: `CSV parsing error: ${error.message}`,
            value: error.code,
          });
        });
      }

      // Process each row
      parseResult.data.forEach((row: any, index: number) => {
        const rowNumber = index + 2; // +2 because header is row 1, and PapaParse is 0-indexed

        try {
          const parsedRow = this.parseRow(row as CSVUserRow, rowNumber);
          validData.push(parsedRow);
        } catch (error) {
          if (error instanceof ValidationError) {
            errors.push({
              row: rowNumber,
              field: error.field,
              message: error.message,
              value: error.value,
            });
          } else {
            errors.push({
              row: rowNumber,
              message: error instanceof Error ? error.message : 'Unknown validation error',
            });
          }
        }
      });

    } catch (error) {
      errors.push({
        row: 0,
        message: `Failed to parse CSV: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }

    const totalRows = validData.length + errors.length;
    const errorRows = errors.length;

    return {
      success: errors.length === 0,
      data: validData,
      errors,
      meta: {
        totalRows,
        validRows: validData.length,
        errorRows,
      },
    };
  }

  /**
   * Parse and validate a single CSV row
   */
  private static parseRow(row: CSVUserRow, rowNumber: number): ParsedUserRow {
    // Check for completely empty rows
    const hasData = Object.values(row).some(value => value && value.trim() !== '');
    if (!hasData) {
      throw new ValidationError('Empty row', 'row', '');
    }

    // Required fields validation
    const councilName = this.validateRequired(row['Council Name'], 'Council Name', rowNumber);
    // Accept both 'Mr / Ms / Etc.' and 'Title' column names
    const titleValue = row['Mr / Ms / Etc.'] || row['Title'];
    const title = this.validateRequired(titleValue, 'Title', rowNumber);
    const firstName = this.validateRequired(row['Name'], 'Name', rowNumber);
    const lastName = this.validateRequired(row['Surname'], 'Surname', rowNumber);
    const designation = this.validateRequired(row['Designation'], 'Designation', rowNumber);
    const email = this.validateRequired(row['E-Mail Address'], 'E-Mail Address', rowNumber);

    // Email format validation
    this.validateEmail(email, rowNumber);

    // Title validation
    this.validateTitle(title, rowNumber);

    // Designation validation
    this.validateDesignation(designation, rowNumber);

    return {
      councilName,
      title,
      firstName,
      lastName,
      designation,
      email,
    };
  }

  /**
   * Validate required field
   */
  private static validateRequired(value: string, fieldName: string, rowNumber: number): string {
    if (!value || value.trim() === '') {
      throw new ValidationError(`Required field '${fieldName}' is empty`, fieldName, value);
    }
    return value.trim();
  }

  /**
   * Validate email format
   */
  private static validateEmail(email: string, rowNumber: number): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new ValidationError('Invalid email format', 'E-Mail Address', email);
    }
  }

  /**
   * Validate title field
   */
  private static validateTitle(title: string, rowNumber: number): void {
    const validTitles = ['Mr', 'Mrs', 'Ms', 'Dr', 'Prof', 'Sir', 'Madam'];
    const normalizedTitle = title.trim();

    if (!validTitles.includes(normalizedTitle)) {
      throw new ValidationError(
        `Invalid title '${title}'. Expected: ${validTitles.join(', ')}`,
        'Mr / Ms / Etc.',
        title
      );
    }
  }

  /**
   * Validate designation field
   */
  private static validateDesignation(designation: string, rowNumber: number): void {
    const validDesignations = [
      'Mayor',
      'Executive Secretary',
      'Secretary',
      'Administrator',
      'Manager',
      'Officer',
      'Assistant',
      'Coordinator',
      'Director',
      'CEO',
      'President',
      'Chairman',
      'Chairperson',
      'Member',
      'Councilor',
      'Councillor',
    ];

    const normalizedDesignation = designation.trim();

    if (!validDesignations.some(valid =>
      normalizedDesignation.toLowerCase().includes(valid.toLowerCase())
    )) {
      throw new ValidationError(
        `Unrecognized designation '${designation}'. Please check spelling or contact admin`,
        'Designation',
        designation
      );
    }
  }
}

/**
 * Custom validation error class
 */
class ValidationError extends Error {
  constructor(
    message: string,
    public field: string,
    public value: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}
