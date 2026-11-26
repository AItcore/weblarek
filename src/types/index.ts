export type ApiPostMethods = "POST" | "PUT" | "DELETE";
export type TPayment = "card" | "cash" | "";
export type TOrderResponse = {
  id: string;
  total: number;
};

export type IBuyerValidationErrors = Partial<Record<keyof IBuyer, string>>;

/* Данные, которые приходят из формы при изменении поля покупателя. */
export type TFormChange = {
  field: keyof IBuyer;
  value: string;
};

/* Результат валидации данных покупателя, который эмитит модель. */
export type TBuyerValidationResult = {
  errors: IBuyerValidationErrors;
  valid: boolean;
};

export interface IApi {
  get<T extends object>(uri: string): Promise<T>;
  post<T extends object>(
    uri: string,
    data: object,
    method?: ApiPostMethods,
  ): Promise<T>;
}

export interface IProduct {
  id: string;
  title: string;
  description: string;
  image: string;
  category: string;
  price: number | null;
}

export interface IBuyer {
  payment: TPayment;
  address: string;
  email: string;
  phone: string;
}

export interface IOrderRequest extends IBuyer {
  total: number;
  items: string[];
}

export interface IOrderResultApi {
  items: IProduct[];
  total: number;
}
