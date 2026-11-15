import { IBuyer, TPayment, IBuyerValidationErrors } from "../../types/index";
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
    this.events.emit('dataBuyer:change')
  }

  saveAddress(address: string) {
    this.data.address = address;
    this.events.emit('dataBuyer:change')
  }

  saveEmail(email: string) {
    this.data.email = email;
    this.events.emit('dataBuyer:change')
  }

  savePhone(phone: string) {
    this.data.phone = phone;
    this.events.emit('dataBuyer:change')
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
