import "./scss/styles.scss";
import { EventEmitter } from "./components/base/Events";
import { ProductCatalog } from "./components/models/ProductCatalog";
import { Api } from "./components/base/Api";
import { API_URL } from "./utils/constants";
import { ServerApi } from "./components/communication/ServerApi";
import { IBuyer, IOrderResultApi, IProduct, TFormChange, TPayment, TBuyerValidationResult, TOrderResponse } from "./types";
import { Gallery } from "./components/views/Gallery";
import { CardCatalog } from "./components/views/Card/CardCatalog";
import { cloneTemplate, ensureElement } from "./utils/utils";
import { CardPreview } from "./components/views/Card/CardPreview";
import { Modal } from "./components/views/Modal";
import { ShoppingCart } from "./components/models/ShoppingCart";
import { Header } from "./components/views/Header";
import { CardBasket } from "./components/views/Card/CardBasket";
import { Basket } from "./components/views/Basket";
import { Buyer } from "./components/models/Buyer";
import { OrderForm } from "./components/views/Form/OrderForm";
import { ContactsForm } from "./components/views/Form/ContactsForm";
import { Success } from "./components/views/Success";

// Инициализация
const events = new EventEmitter();
const productsModel = new ProductCatalog(events);
const apiModel = new Api(API_URL);
const serverApiModel = new ServerApi(apiModel);
const shoppingCartModel = new ShoppingCart(events);
const buyerModel = new Buyer(events);

// Создаём представления один раз
const gallery = new Gallery(ensureElement('.gallery'));
const modal = new Modal(ensureElement('#modal-container'), events);
const header = new Header(ensureElement('.header'), events);
const basketTemplate = cloneTemplate('#basket');
const currentOrderForm = new OrderForm(cloneTemplate('#order'), events);
const currentContactsForm = new ContactsForm(cloneTemplate('#contacts'), events);

// Запрос на сервер для получения каталога товаров
serverApiModel
    .getProducts()
    .then((result: IOrderResultApi) => {
        console.log("Товары получены с сервера");
        productsModel.saveProducts(result.items);
    })
    .catch((error) => {
        console.error("Ошибка", error);
    });

// Обработчик изменения каталога
events.on("card-catalog:changed", () => {
    const items = productsModel.getProducts().map((item) => {
        const cardCatalog = new CardCatalog(cloneTemplate("#card-catalog"), {
            onClick: () => events.emit("card:selected", item),
        });
        return cardCatalog.render(item);
    });
    gallery.render({ catalog: items });
});

// Карточки превью создаём один раз и будем ререндерить с новыми данными
const cardPreviewTemplate = cloneTemplate('#card-preview');
const cardPreview = new CardPreview(cardPreviewTemplate, {
    onButtonClick: () => {
        events.emit('card:button-click')
    }
});

events.on('card:button-click', ()=> {
    const product = productsModel.getProduct()
    if (!product) return;

    if (shoppingCartModel.checkSelectedProduct(product.id)){
        shoppingCartModel.deleteSelectedProduct(product.id);
    } else if (product.price !== null){
        shoppingCartModel.addSelectedProduct(product);
    }
    updateCardPreviewButtonState(product);
    modal.close();
})

let basket: Basket | null = null;
let success: Success | null = null;

// Функция для обновления состояния кнопки в карточке превью
function updateCardPreviewButtonState(product: IProduct): void {
    const isInCart = shoppingCartModel.checkSelectedProduct(product.id);
    if (product.price === null) {
        cardPreview.cardButtonText = 'Недоступно';
        cardPreview.disabled = true;
    } else if (isInCart) {
        cardPreview.cardButtonText = 'Удалить из корзины';
        cardPreview.disabled = false;
    } else {
        cardPreview.cardButtonText = 'В корзину';
        cardPreview.disabled = false;
    }
}


// Обработчик выбора карточки
events.on("card:selected", (item: IProduct) => {
    productsModel.saveProduct(item);
});


// Обработчик выбранного продукта
events.on("product:selected", (item: IProduct) => {
    // Обновляем данные в существующей карточке превью
    cardPreview.render({
        title: item.title,
        price: item.price,
        image: item.image,
        category: item.category,
        description: item.description,
    });

    // Обновляем состояние кнопки
    updateCardPreviewButtonState(item);

    modal.content = cardPreview.getContainer();
    modal.open();
});


// Обработчик изменения корзины
events.on("basket:changed", () => {
    console.log('Текущие товары в корзине:', shoppingCartModel.getSelectedProducts());

    if (!basket) {
        basket = new Basket(basketTemplate, events);
    }

    // Обновляем отображение корзины
    const basketItems = getBasketItems();

    basket.render({
        items: basketItems,
        price: shoppingCartModel.getTotal() || 0
    });

    header.counter = shoppingCartModel.getSelectedProductsAmount();
    basket.setPurchaseOpportunity(shoppingCartModel.getSelectedProductsAmount() === 0);
});

// Отображение списка товаров корзины
function getBasketItems(): HTMLElement[] {
    return shoppingCartModel.getSelectedProducts().map((product, index) => {
        const cardBasket = new CardBasket(
            cloneTemplate("#card-basket"),
            () => shoppingCartModel.deleteSelectedProduct(product.id)
        );
        return cardBasket.render({
            title: product.title,
            price: product.price,
            index: index + 1
        });
    });
}

// Открываем форму заказа
events.on('order:open', () => {
    modal.content = currentOrderForm.render();
    modal.open(); // Открываем модальное окно
});

// Переход к форме контактов
events.on('order:submit', () => {
    modal.content = currentContactsForm.render();
    modal.open(); // Открываем модальное окно
});

// Обработка отправки контактов
events.on('contacts:submit', () => {
    const orderData = {
        ...buyerModel.getData(),
        items: shoppingCartModel.getSelectedProducts().map((item) => item.id),
        total: shoppingCartModel.getTotal(),
    };

    serverApiModel.postOrder(orderData)
        .then((response: TOrderResponse) => {
            // Создаём Success один раз или используем существующий
            if (!success) {
                success = new Success(cloneTemplate('#success'), {
                    onClick: () => {
                        modal.close();
                    },
                });
            }
            success.total = response.total; // Берём total из ответа сервера
            modal.content = success.render();
            modal.open(); // Открываем модальное окно с успехом

            buyerModel.clearBuyerData();
            shoppingCartModel.clearShoppingCart();
        })
        .catch((error) => {
            console.error('Ошибка при оформлении заказа:', error);
        });
});

// Данные покупателя изменились: обновляем поля и валидацию обеих форм
function validateOrderForm(): void {
    const buyerData = buyerModel.getData();
    const errors = buyerModel.validate();

    currentOrderForm.render({
        address: buyerData.address,
        payment: buyerData.payment,
        errors: [errors.address, errors.payment].filter(Boolean) as string[],
        valid: !errors.address && !errors.payment,
    });

    currentContactsForm.render({
        email: buyerData.email,
        phone: buyerData.phone,
        errors: [errors.email, errors.phone].filter(Boolean) as string[],
        valid: !errors.email && !errors.phone,
    });
}

events.on<TBuyerValidationResult>('buyer:changed', validateOrderForm);

// Изменение поля в форме: сохраняем данные в модель через единый сеттер
function saveBuyerField({ field, value }: TFormChange): void {
    const setters: Record<keyof IBuyer, (value: string) => void> = {
        payment: (value) => buyerModel.savePaymentType(value as TPayment),
        address: (value) => buyerModel.saveAddress(value),
        email: (value) => buyerModel.saveEmail(value),
        phone: (value) => buyerModel.savePhone(value),
    };

    setters[field](value);
}

events.on<TFormChange>('order:changed', saveBuyerField);

events.on('basket:open', () => {
    if (!basket) {
        basket = new Basket(basketTemplate, events);
    }
    const basketItems = getBasketItems();
    
    basket.setPurchaseOpportunity(shoppingCartModel.getSelectedProductsAmount() === 0)

    basket.render({
        items: basketItems,
        price: shoppingCartModel.getTotal() || 0
    });

    modal.content = basket.getContainer();
    modal.open();
});

// Инициализация обработчика корзины в шапке
header.addBasketButtonClick(() => {
    events.emit('basket:open');
});