// Result helper class for functional error handling
export class Result<T, E = Error> {
  private constructor(
    public readonly success: boolean,
    public readonly data?: T,
    public readonly error?: E
  ) {}

  static ok<T>(data: T): { success: true; data: T } {
    return { success: true, data }
  }

  static fail<E = Error>(error: E): { success: false; error: E } {
    return { success: false, error }
  }
}

// Export the type as well
export type ResultType<T, E = Error> = 
  | { success: true; data: T } 
  | { success: false; error: E }
