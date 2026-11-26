import { IBuyer, TPayment, IBuyerValidationErrors, TBuyerValidationResult } from "../../types/index";
import { IEvents } from "../base/Events";

export class Buyer {
  protected data: IBuyer;

  constructor(protected events: IEvents) {
    this.data = {
      payment: "",
      address: "",
      email: "",
      phone: "",
    };
  }

  savePaymentType(payment: TPayment) {
    this.data.payment = payment;
    this.emitChange();
  }

  saveAddress(address: string) {
    this.data.address = address;
    this.emitChange();
  }

  saveEmail(email: string) {
    this.data.email = email;
    this.emitChange();
  }

  savePhone(phone: string) {
    this.data.phone = phone;
    this.emitChange();
  }

  getData(): IBuyer {
    return this.data;
  }

  clearBuyerData() {
    this.data = {
      payment: "",
      address: "",
      email: "",
      phone: "",
    };
    this.emitChange();
  }

  // Эмитим одно событие об изменении данных вместе с результатом валидации
  protected emitChange() {
    const errors = this.validate();
    this.events.emit<TBuyerValidationResult>("buyer:changed", {
      errors,
      valid: Object.keys(errors).length === 0,
    });
  }

  validate(): IBuyerValidationErrors {
    const errors: IBuyerValidationErrors = {};

    if (!this.data.payment.trim()) {
      errors.payment = "Не выбран вид оплаты";
    }
    if (!this.data.address.trim()) {
      errors.address = "Укажите адрес";
    }

    if (!this.data.email.trim()) {
      errors.email = "Укажите email";
    }

    if (!this.data.phone.trim()) {
      errors.phone = "Укажите телефон";
    }

    return errors;
  }
}
