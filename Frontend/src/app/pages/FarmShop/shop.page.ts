
import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  Injector,
  afterNextRender
} from '@angular/core';

import { CommonModule } from '@angular/common';
import {
  Subscription,
  timer,
  switchMap,
  catchError,
  EMPTY,
  from,
  of,
  concatMap,
  map,
  toArray,
  finalize,
  Observable
} from 'rxjs';
import { StatutCommande } from '../../enumeration/statut-commande';
import { OffreProduit, OffreProduitRequest } from '../../models/offre-produit';
import { OffreProduitService } from '../../services/offre-produit';
import { SessionService } from '../../services/session.service';
import { BasketService } from '../../services/basket.service';
import { Role } from '../../enumeration/role';
import { Notification } from '../../models/notification';
import {
  CommandeRequest,
  CommandeResponse
} from '../../models/commande';

import {
  LigneCommandeRequest
} from '../../models/ligne-commande';

import {
  CommandeService
} from '../../services/commande.service';

import {
  NotificationService
} from '../../services/notification.service';
import Swal from 'sweetalert2';
import { PaymentService }
  from '../../services/payment.service';

import { CarteBancaireService }
  from '../../services/carte-bancaire.service';

import { PaymentRequest, PaymentResponse }
  from '../../models/payment';

import { CarteBancaireResponse }
  from '../../models/carte-bancaire';

import { MethodePayment }
  from '../../enumeration/methode-payment';

import { StatutPayment }
  from '../../enumeration/statut-payment';

import { firstValueFrom }
  from 'rxjs';

  import {
  ActivatedRoute,
  RouterLink
} from '@angular/router';
import { StockService } from '../../services/stock.service';
import { LotResponse } from '../../models/lot';
import {SiteHeaderComponent} from "../../shared/site-header/site-header.component";
@Component({
  selector: 'app-shop-page',
  standalone: true,
    imports: [
        CommonModule,
        RouterLink,
        SiteHeaderComponent
    ],
  templateUrl: './shop.page.html'
})
export class ShopPageComponent implements OnInit, OnDestroy {

  // ==================== SERVICES ====================

  private readonly offreService = inject(OffreProduitService);
  private readonly stockService =
  inject(StockService);

  private readonly injector = inject(Injector);

  readonly session = inject(SessionService);

  readonly basket = inject(BasketService);
  private readonly route = inject(ActivatedRoute);

  private offresSubscription?: Subscription;

  private basketMessageTimer?: ReturnType<typeof setTimeout>;
private readonly commandeService =
  inject(CommandeService);

  private readonly paymentService =
  inject(PaymentService);

private readonly carteBancaireService =
  inject(CarteBancaireService);

// ==================== PRODUCT IMAGE ====================

selectedImageFile = signal<File | null>(null);

productImagePreview = signal('');

imageUploading = signal(false);

imageError = signal('');

  // ==================== PRODUCT MANAGEMENT ====================

productModalOpen = signal(false);

productMode = signal<'add' | 'edit'>('add');

selectedProduct = signal<OffreProduit | null>(null);

savingProduct = signal(false);

productError = signal('');

productForm = signal<OffreProduitRequest>({

  lotId: null,

  nomProduit: '',

  description: '',

  prixUnitaire: 0,

  unite: 'kg',

  quantiteDispo: 0,

  qualite: 'STANDARD',

  categorie: 'VEG_FRUIT',

  imageUrl: '',

  agriculteurId: 0

});

// ==================== EXPLOITATION STOCK ====================

readonly availableLots = signal<LotResponse[]>([]);

readonly loadingLots = signal(false);

readonly stockError = signal('');

private stockSubscription?: Subscription;

readonly selectedLot = computed(() => {

  const lotId = this.productForm().lotId;

  return this.availableLots().find(
    lot => lot.id === lotId
  ) ?? null;

});

readonly productLotRequired = computed(() => {

  return this.productMode() === 'add' ||

    this.selectedProduct()?.lotId != null;

});

readonly productQualities = [
  { value: 'PREMIUM', label: 'Premium' },
  { value: 'STANDARD', label: 'Standard' },
  { value: 'SECONDE_QUALITE', label: 'Second quality' }
];

readonly productCategories = [
  { value: 'VEG_FRUIT', label: 'Veg & fruit' },
  { value: 'EGGS', label: 'Eggs' },
  { value: 'HONEY', label: 'Honey' },
  { value: 'PRESERVES', label: 'Preserves' },
  { value: 'MEAT_BOXES', label: 'Meat boxes' }
];

readonly productUnits = [
  'kg',
  'g',
  'piece',
  'box',
  'jar',
  'dozen',
  'litre'
];
  // ==================== ORDERS ====================

submittingOrder = signal(false);

createdOrders = signal<CommandeResponse[]>([]);

orderSuccessMessage = signal('');

orderErrorMessage = signal('');
// ==================== ORDER DETAILS ====================

readonly StatutCommande = StatutCommande;

selectedOrder = signal<CommandeResponse | null>(null);

orderDetailsOpen = signal(false);

orderDetailsLoading = signal(false);

orderDetailsError = signal('');

processingOrder = signal(false);

readonly canManageSelectedOrder = computed(() => {

  const order = this.selectedOrder();

  return this.session.isAgriculteur() &&
    order !== null &&
    order.agriculteurId === this.session.userId() &&
    order.statut === StatutCommande.EN_ATTENTE;

});


// ==================== USER ACCOUNT ====================

readonly profileOpen = signal(false);

toggleProfile(): void {

  this.profileOpen.update(value => !value);

}

async logout(): Promise<void> {

  this.profileOpen.set(false);

  this.notificationOpen.set(false);

  this.notificationSubscription?.unsubscribe();

  this.offresSubscription?.unsubscribe();

  this.basket.clear();

  await this.session.logout();

}

  // ==================== CONFIGURATION ====================

readonly backendUrl = 'http://localhost:8080/marche';

  readonly Role = Role;

  readonly DELIVERY_FEE = 7;

  readonly FREE_DELIVERY_THRESHOLD = 100;

  // ==================== PAYMENT ====================

paymentOpen = signal(false);

paymentLoading = signal(false);

processingPayment = signal(false);

paymentError = signal('');

paymentCards = signal<CarteBancaireResponse[]>([]);

selectedCardId = signal<number | null>(null);

completedPayment = signal<PaymentResponse | null>(null);


readonly selectedPaymentCard = computed(() => {

  return this.paymentCards().find(

    card => card.idCarte === this.selectedCardId()

  ) ?? null;

});


readonly canPaySelectedOrder = computed(() => {

  const order = this.selectedOrder();

  return this.session.isClient() &&

    order !== null &&

    order.clientId === this.session.userId() &&

    order.statut === StatutCommande.ACCEPTEE;

});

// ==================== OPEN PAYMENT ====================

async openPayment(): Promise<void> {

  if (
    !this.canPaySelectedOrder() ||
    this.processingPayment() ||
    this.paymentLoading()
  ) {
    return;
  }

  const order = this.selectedOrder();

  if (!order) {
    return;
  }

  const clientId = this.session.userId();

  this.paymentError.set('');

  this.paymentCards.set([]);

  this.selectedCardId.set(null);

  this.completedPayment.set(null);

  this.paymentOpen.set(true);

  this.paymentLoading.set(true);

  try {

    const cards = await firstValueFrom(

      this.carteBancaireService
        .getCartesByClient(clientId)

    );

    if (
     this.session.user()?.id !== clientId ||
      !this.paymentOpen() ||
      this.selectedOrder()?.id !== order.id
    ) {
      return;
    }

    // Garder uniquement les cartes non expirées

    const today = new Date();

    const localDate =
      `${today.getFullYear()}-` +
      `${String(today.getMonth() + 1).padStart(2, '0')}-` +
      `${String(today.getDate()).padStart(2, '0')}`;

    const validCards = cards.filter(

      card => card.expirationDate >= localDate

    );

    this.paymentCards.set(validCards);

    if (validCards.length > 0) {

      this.selectedCardId.set(
        validCards[0].idCarte
      );

    } else {

      this.paymentError.set(
        'No valid payment card is available.'
      );

    }

  } catch (error) {

    console.error(
      'Unable to load payment cards:',
      error
    );

    this.paymentError.set(
      'Unable to load your payment cards.'
    );

  } finally {

    this.paymentLoading.set(false);

  }

}

closePayment(): void {

  if (
    this.processingPayment() ||
    this.paymentLoading()
  ) {
    return;
  }

  this.paymentOpen.set(false);

  this.paymentError.set('');

  this.selectedCardId.set(null);

  this.paymentCards.set([]);

}

// ==================== CONFIRM PAYMENT ====================

async confirmPayment(): Promise<void> {

  const order = this.selectedOrder();

  const cardId = this.selectedCardId();

  if (
    !order ||
    !this.canPaySelectedOrder() ||
    this.processingPayment() ||
    this.paymentLoading()
  ) {
    return;
  }

  if (
    cardId === null ||
    !this.selectedPaymentCard()
  ) {

    this.paymentError.set(
      'Please select a payment card.'
    );

    return;

  }

  this.processingPayment.set(true);

  this.paymentError.set('');

  const request: PaymentRequest = {

    commandeId: order.id,

    clientId: this.session.userId(),

    methode: MethodePayment.CARTE_BANCAIRE,

    carteId: cardId

  };

  console.log('Payment request:', request);

  try {

    const payment = await firstValueFrom(

      this.paymentService.effectuerPayment(request)

    );

    console.log('Payment response:', payment);

    if (payment.statut !== StatutPayment.REUSSI) {

      this.paymentError.set(
        'The payment has not been confirmed.'
      );

      return;

    }

    this.completedPayment.set(payment);

    // Actualiser immédiatement le statut

    this.selectedOrder.update(currentOrder =>

      currentOrder?.id === order.id

        ? {
            ...currentOrder,
            statut: payment.statutCommande
          }

        : currentOrder

    );

    // Supprimer l'ancienne notification
    // d'acceptation du client

    this.notifications.update(items =>

      items.filter(notification =>

        !(
          notification.commandeId === order.id &&
          notification.type === 'COMMANDE_ACCEPTEE'
        )

      )

    );

    this.paymentOpen.set(false);

    this.startNotificationPolling();

    await Swal.fire({

      icon: 'success',

      title: 'Payment successful!',

      html: `

        <p>Your order has been confirmed.</p>

        <div style="
          background: #edf5e9;
          padding: 20px;
          border-radius: 14px;
          margin: 18px 0;
        ">

          <p>Order #${payment.commandeId}</p>

          <strong style="
            color: #285943;
            font-size: 30px;
          ">
            ${payment.montant.toFixed(3)} DT
          </strong>

          <p>Payment reference #${payment.id}</p>

        </div>

        <p>The farmer has been notified.</p>

        <small>
          Simulated payment.
          No real money has been charged.
        </small>

      `,

      confirmButtonText: 'Done',

      confirmButtonColor: '#285943',

      allowOutsideClick: false

    });

  } catch (error: any) {

    console.error('Payment failed:', error);

    this.paymentError.set(

      error.error?.message ||

      'Unable to complete payment. Please try again.'

    );

  } finally {

    this.processingPayment.set(false);

  }

}


  // ==================== PRODUCTS ====================

  offres = signal<OffreProduit[]>([]);

  loading = signal(true);

  errorMessage = signal('');

  


  // ==================== NOTIFICATIONS ====================

  notificationOpen = signal(false);

  basketMessage = signal('');
  
  private readonly notificationService =
  inject(NotificationService);

private notificationSubscription?: Subscription;

notifications = signal<Notification[]>([]);

notificationLoading = signal(false);

notificationError = signal('');

readonly unreadCount = computed(() =>
  this.notifications().filter(
    notification => !notification.lue
  ).length
);


  // ==================== FILTERS & SORT ====================

  selectedCategory = signal('all');

  selectedSort = signal('featured');


  // ==================== COLLECTION & DELIVERY ====================

  fulfilMode = signal<'collect' | 'deliver'>('collect');

  collectionDate = signal('');

  deliveryAddress = signal('');

  deliveryPostcode = signal('');

  postcodeValid = signal(false);

  postcodeMessage = signal('');

  checkoutError = signal('');

  checkoutMessage = signal('');

  readonly collectionDays = this.generateCollectionDays();


  // ==================== FILTERED PRODUCTS ====================

  readonly filteredOffres = computed(() => {

    let result = [...this.offres()];

    const category = this.selectedCategory();

    if (category !== 'all') {

      result = result.filter(
        offre =>
          this.getCategoryKey(offre.categorie) === category
      );

    }

    switch (this.selectedSort()) {

      case 'low':
      case 'price-asc':

        result.sort(
          (a, b) => a.prixUnitaire - b.prixUnitaire
        );

        break;

      case 'high':
      case 'price-desc':

        result.sort(
          (a, b) => b.prixUnitaire - a.prixUnitaire
        );

        break;

      case 'name':

        result.sort(
          (a, b) =>
            a.nomProduit.localeCompare(b.nomProduit)
        );

        break;

      case 'newest':

        result.sort((a, b) => {

          const dateA = a.datePub
            ? new Date(a.datePub).getTime()
            : 0;

          const dateB = b.datePub
            ? new Date(b.datePub).getTime()
            : 0;

          return dateB - dateA;

        });

        break;

      default:

        break;

    }

    return result;

  });


  // ==================== FREE DELIVERY ====================

  readonly remainingForFreeDelivery = computed(() =>

    Math.max(
      0,
      this.FREE_DELIVERY_THRESHOLD - this.basket.total()
    )

  );


  readonly freeDeliveryProgress = computed(() =>

    Math.min(
      100,
      Math.max(
        0,
        (this.basket.total() /
          this.FREE_DELIVERY_THRESHOLD) * 100
      )
    )

  );


  // ==================== DELIVERY FEE ====================

  readonly deliveryFee = computed(() => {

    if (this.basket.items().length === 0) {

      return 0;

    }

    if (this.fulfilMode() === 'collect') {

      return 0;

    }

    if (
      this.basket.total() >=
      this.FREE_DELIVERY_THRESHOLD
    ) {

      return 0;

    }

    return this.DELIVERY_FEE;

  });


  // ==================== GRAND TOTAL ====================

  readonly grandTotal = computed(() =>

    this.basket.total() + this.deliveryFee()

  );

  // ==================== ORDER BREAKDOWN BY FARMER ====================

readonly farmerOrderBreakdown = computed(() => {

  const groups = new Map<number, {
    farmerId: number;
    farmerName: string;
    productCount: number;
    totalQuantity: number;
    subtotal: number;
  }>();

  for (const item of this.basket.items()) {

    const offre = item.offre;

    const farmerId = offre.agriculteurId ?? 0;

    // Récupérer les informations de l'agriculteur
    const farmerInfo = offre as OffreProduit & {
      nomAgriculteur?: string;
      prenomAgriculteur?: string;
    };

    const fullName = [
      farmerInfo.prenomAgriculteur,
      farmerInfo.nomAgriculteur
    ].filter(Boolean).join(' ');

    const farmerName = fullName ||
      (farmerId ? `Farmer #${farmerId}` : 'Unknown farmer');

    if (!groups.has(farmerId)) {

      groups.set(farmerId, {
        farmerId: farmerId,
        farmerName: farmerName,
        productCount: 0,
        totalQuantity: 0,
        subtotal: 0
      });

    }

    const group = groups.get(farmerId)!;

    group.productCount += 1;

    group.totalQuantity += item.quantity;

    group.subtotal +=
      offre.prixUnitaire * item.quantity;

  }

  return Array.from(groups.values());

});


  // ==================== INITIALISATION ====================

ngOnInit(): void {

  this.collectionDate.set(

    this.collectionDays[0]?.value ?? ''

  );

  this.loadOffres();

  this.startNotificationPolling();

  // ==================== OPEN ORDER FROM HISTORY ====================

  const orderId = Number(

    this.route.snapshot.queryParamMap.get('orderId')

  );

  if (

    Number.isSafeInteger(orderId) &&

    orderId > 0

  ) {

    this.viewOrder(orderId);

  }
    // ==================== OPEN BASKET FROM HEADER ====================

    if (this.route.snapshot.queryParamMap.get('basket') === 'open') {

        setTimeout(() => {

            const drawer = document.getElementById('basket');

            (window as any).bootstrap?.Offcanvas
                .getOrCreateInstance(drawer)
                ?.show();

        });

    }

}


  // ==================== LOAD PRODUCTS ====================

  loadOffres(): void {

    // Annuler la requête précédente

    this.offresSubscription?.unsubscribe();

    this.loading.set(true);

    this.errorMessage.set('');

    // Vider les produits de l'ancien rôle

    this.offres.set([]);

    // Choisir l'API selon le rôle

    const request$ = this.session.isAgriculteur()

      ? this.offreService.getOffresByAgriculteur(
          this.session.userId()
        )

    : this.offreService.getOffresDisponibles();


    this.offresSubscription = request$.subscribe({

      next: (data) => {

        this.offres.set(data);

        this.loading.set(false);

        console.log('Role:', this.session.role());

        console.log('User ID:', this.session.userId());

        console.log('Products:', data);

        afterNextRender(() => {

          this.initOriginalScript();

        }, {
          injector: this.injector
        });

      },

      error: (error) => {

        console.error('Unable to load products:', error);

        this.errorMessage.set(
          'Unable to load products.'
        );

        this.loading.set(false);

        afterNextRender(() => {

          this.initOriginalScript();

        }, {
          injector: this.injector
        });

      }

    });

  }


  // ==================== ORIGINAL JAVASCRIPT ====================

  private initOriginalScript(): void {

    // Eviter le chargement multiple du script

    if (
      document.querySelector(
        'script[data-furrow-init]'
      )
    ) {

      return;

    }

    const script = document.createElement('script');

    script.src = '/js/main.js';

    script.dataset['furrowInit'] = 'true';

    document.body.appendChild(script);

  }


  // ==================== CATEGORY KEY ====================

  getCategoryKey(categorie: string): string {

    switch (categorie) {

      case 'VEG_FRUIT':
        return 'veg';

      case 'EGGS':
        return 'eggs';

      case 'HONEY':
        return 'honey';

      case 'PRESERVES':
        return 'preserves';

      case 'MEAT_BOXES':
        return 'meat';

      default:
        return categorie.toLowerCase();

    }

  }


  // ==================== CATEGORY LABEL ====================

  getCategoryLabel(categorie: string): string {

    switch (categorie) {

      case 'VEG_FRUIT':
        return 'Veg & fruit';

      case 'EGGS':
        return 'Eggs';

      case 'HONEY':
        return 'Honey';

      case 'PRESERVES':
        return 'Preserves';

      case 'MEAT_BOXES':
        return 'Meat boxes';

      default:
        return categorie;

    }

  }


  // ==================== CATEGORY COUNT ====================

  countByCategory(categorie: string): number {

    return this.offres().filter(

      offre => offre.categorie === categorie

    ).length;

  }






  // ==================== NOTIFICATIONS ====================

  toggleNotifications(): void {

    this.notificationOpen.update(
      value => !value
    );

  }

startNotificationPolling(): void {

  this.notificationSubscription?.unsubscribe();

  this.notifications.set([]);
  this.notificationError.set('');
  this.notificationLoading.set(true);

  const userId = this.session.userId();

  this.notificationSubscription = timer(0, 5000)
    .pipe(

      switchMap(() =>
        this.notificationService
          .getNotifications(userId)
          .pipe(

            catchError(error => {

              console.error(
                'Unable to load notifications:',
                error
              );

              this.notificationError.set(
                'Unable to load notifications.'
              );

              this.notificationLoading.set(false);

              return EMPTY;
            })
          )
      )
    )
    .subscribe(data => {

      this.notifications.set(data);

      this.notificationLoading.set(false);

      this.notificationError.set('');
    });
}

markNotificationAsRead(notification: Notification): void {

  if (notification.lue) {
    return;
  }

  const userId = this.session.userId();

  this.notificationService
    .markAsRead(notification.id, userId)
    .subscribe({

      next: updatedNotification => {

      if (this.session.user()?.id !== userId) {

  return;

}

        this.notifications.update(items =>
          items.map(item =>
            item.id === updatedNotification.id
              ? updatedNotification
              : item
          )
        );
      },

      error: error => {

        console.error(error);

        this.notificationError.set(
          'Unable to update notification.'
        );
      }
    });
}

markAllNotificationsAsRead(): void {

  const userId = this.session.userId();

  this.notificationService
    .markAllAsRead(userId)
    .subscribe({

      next: () => {

       if (this.session.user()?.id !== userId) {

  return;

}

        this.notifications.update(items =>
          items.map(item => ({
            ...item,
            lue: true
          }))
        );
      },

      error: error => {

        console.error(error);

        this.notificationError.set(
          'Unable to update notifications.'
        );
      }
    });
}

getNotificationIcon(type: string): string {

  switch (type) {

    case 'NOUVELLE_COMMANDE':

      return '🛒';

    case 'COMMANDE_ACCEPTEE':

      return '✓';

    case 'COMMANDE_REFUSEE':

      return '✕';

    case 'COMMANDE_ANNULEE':

      return '⚠';

    case 'PAIEMENT_EFFECTUE':

      return '💳';

    case 'LIVRAISON_DEMARREE':

      return '🚚';

    case 'LIVRAISON_TERMINEE':

      return '📦';

    default:

      return '🔔';

  }

}

private removeProcessedOrderNotification(
  orderId: number
): void {

  this.notifications.update(items =>

    items.filter(notification =>

      !(
        notification.commandeId === orderId &&
        notification.type === 'NOUVELLE_COMMANDE'
      )

    )

  );

}
// ==================== VIEW ORDER ====================

viewOrder(orderId: number): void {

  if (this.processingOrder()) {
    return;
  }

  const userId = this.session.userId();

  this.notificationOpen.set(false);

  this.selectedOrder.set(null);

  this.orderDetailsError.set('');

  this.orderDetailsOpen.set(true);

  this.orderDetailsLoading.set(true);

  this.commandeService
    .getCommandeById(orderId)
    .subscribe({

      next: order => {

        if (
          this.session.userId() !== userId ||
          !this.orderDetailsOpen()
        ) {
          return;
        }

        const authorized =
          this.session.isAgriculteur()
            ? order.agriculteurId === userId
            : order.clientId === userId;

        if (!authorized) {

          this.orderDetailsError.set(
            'You cannot access this order.'
          );

          this.orderDetailsLoading.set(false);

          return;
        }

        this.selectedOrder.set(order);

        this.orderDetailsLoading.set(false);

        console.log('Selected order:', order);

      },

      error: error => {

        console.error('Unable to load order:', error);

        this.orderDetailsError.set(
          'Unable to load order details.'
        );

        this.orderDetailsLoading.set(false);

      }

    });

}
// ==================== CLOSE ORDER DETAILS ====================

closeOrderDetails(): void {

  if (this.processingOrder()) {
    return;
  }

  this.orderDetailsOpen.set(false);

  this.selectedOrder.set(null);

  this.orderDetailsError.set('');

  this.orderDetailsLoading.set(false);

}
// ==================== ORDER STATUS LABEL ====================

getOrderStatusLabel(statut: StatutCommande): string {

  switch (statut) {

    case StatutCommande.EN_ATTENTE:
      return 'Pending confirmation';

    case StatutCommande.ACCEPTEE:
      return 'Accepted - Awaiting payment';

    case StatutCommande.REFUSEE:
      return 'Rejected';

    case StatutCommande.CONFIRMEE:
      return 'Paid and confirmed';

    case StatutCommande.EN_PREPARATION:
      return 'Preparing order';

    case StatutCommande.EN_LIVRAISON:
      return 'Out for delivery';

    case StatutCommande.LIVREE:
      return 'Delivered';

    case StatutCommande.ANNULEE:
      return 'Cancelled';

    default:
      return statut;

  }

}
// ==================== ACCEPT ORDER ====================

async acceptOrder(): Promise<void> {

  const order = this.selectedOrder();

  if (
    !order ||
    !this.canManageSelectedOrder() ||
    this.processingOrder()
  ) {
    return;
  }

  this.processingOrder.set(true);

  const result = await Swal.fire({

    icon: 'question',

    title: 'Accept this order?',

    text:
      `Order #${order.id} will be accepted. ` +
      'The customer will be notified and can proceed to payment.',

    showCancelButton: true,

    confirmButtonText: 'Yes, accept order',

    cancelButtonText: 'Cancel',

    confirmButtonColor: '#285943',

    cancelButtonColor: '#6c757d'

  });

  if (!result.isConfirmed) {

    this.processingOrder.set(false);

    return;

  }

  this.commandeService
    .accepterCommande(order.id)
    .pipe(
      finalize(() => this.processingOrder.set(false))
    )
    .subscribe({

    next: updatedOrder => {

  this.selectedOrder.set(updatedOrder);

  this.removeProcessedOrderNotification(
    updatedOrder.id
  );

  this.startNotificationPolling();

        Swal.fire({

          icon: 'success',

          title: 'Order accepted!',

          text:
            'The customer has been notified. ' +
            'You are now waiting for payment.',

          confirmButtonColor: '#285943'

        });

      },

      error: error => {

        console.error('Accept order error:', error);

        Swal.fire({

          icon: 'error',

          title: 'Unable to accept order',

          text:
            error.error?.message ||
            'An error occurred while accepting the order.',

          confirmButtonColor: '#285943'

        });

      }

    });

}
// ==================== REJECT ORDER ====================

async rejectOrder(): Promise<void> {

  const order = this.selectedOrder();

  if (
    !order ||
    !this.canManageSelectedOrder() ||
    this.processingOrder()
  ) {
    return;
  }

  this.processingOrder.set(true);

  const result = await Swal.fire({

    icon: 'warning',

    title: 'Reject this order?',

    text:
      `Order #${order.id} will be rejected. ` +
      'Reserved products will be returned to your stock ' +
      'and the customer will be notified.',

    showCancelButton: true,

    confirmButtonText: 'Yes, reject order',

    cancelButtonText: 'Cancel',

    confirmButtonColor: '#c74b4b',

    cancelButtonColor: '#6c757d'

  });

  if (!result.isConfirmed) {

    this.processingOrder.set(false);

    return;

  }

  this.commandeService
    .refuserCommande(order.id)
    .pipe(
      finalize(() => this.processingOrder.set(false))
    )
    .subscribe({

     next: updatedOrder => {

  this.selectedOrder.set(updatedOrder);

  this.removeProcessedOrderNotification(
    updatedOrder.id
  );

  this.loadOffres();

  this.startNotificationPolling();

        Swal.fire({

          icon: 'success',

          title: 'Order rejected',

          text:
            'The customer has been notified ' +
            'and the reserved stock has been restored.',

          confirmButtonColor: '#285943'

        });

      },

      error: error => {

        console.error('Reject order error:', error);

        Swal.fire({

          icon: 'error',

          title: 'Unable to reject order',

          text:
            error.error?.message ||
            'An error occurred while rejecting the order.',

          confirmButtonColor: '#285943'

        });

      }

    });

}
  // ==================== ADD TO BASKET ====================

  addToBasket(offre: OffreProduit): void {

      if (
      this.submittingOrder() ||
      !this.session.isClient()
    ) {
      return;
    }

    const added = this.basket.add(offre);

    if (added) {

      this.showBasketMessage(
        `${offre.nomProduit} added to your basket!`
      );

    } else {

      this.showBasketMessage(
        'Available stock limit reached.'
      );

    }

    this.resetCheckoutMessages();

  }


  // ==================== INCREASE QUANTITY ====================

  increaseQuantity(id: number): void {

      if (
      this.submittingOrder() ||
      !this.session.isClient()
    ) {
      return;
    }

    this.basket.increase(id);

    this.resetCheckoutMessages();

  }


  // ==================== DECREASE QUANTITY ====================

  decreaseQuantity(id: number): void {

      if (
      this.submittingOrder() ||
      !this.session.isClient()
    ) {
      return;
    }

    this.basket.decrease(id);

    this.resetCheckoutMessages();

  }


  // ==================== REMOVE PRODUCT ====================

  removeFromBasket(id: number): void {

    if (
  this.submittingOrder() ||
  !this.session.isClient()
) {
  return;
}

    this.basket.remove(id);

    this.resetCheckoutMessages();

    this.showBasketMessage(
      'Product removed from your basket.'
    );

  }


  // ==================== CLEAR BASKET ====================

  clearBasket(): void {

  if (
  this.submittingOrder() ||
  !this.session.isClient()
) {
  return;
}

    this.basket.clear();

    this.resetCheckoutMessages();

    this.showBasketMessage(
      'Your basket has been cleared.'
    );

  }


  // ==================== BASKET MESSAGE ====================

  private showBasketMessage(message: string): void {

    clearTimeout(this.basketMessageTimer);

    this.basketMessage.set(message);

    this.basketMessageTimer = setTimeout(() => {

      this.basketMessage.set('');

    }, 3000);

  }


  // ==================== COLLECTION DAYS ====================

  private generateCollectionDays():
    { value: string; label: string }[] {

    const days: {
      value: string;
      label: string;
    }[] = [];

    for (let i = 1; i <= 7; i++) {

      const date = new Date();

      date.setDate(date.getDate() + i);

      const year = date.getFullYear();

      const month = String(
        date.getMonth() + 1
      ).padStart(2, '0');

      const day = String(
        date.getDate()
      ).padStart(2, '0');

      days.push({

        value: `${year}-${month}-${day}`,

        label: date.toLocaleDateString('en-GB', {

          weekday: 'long',

          day: 'numeric',

          month: 'long'

        })

      });

    }

    return days;

  }


  // ==================== FULFILMENT MODE ====================

  changeFulfilMode(
    mode: 'collect' | 'deliver'
  ): void {

      if (
      this.submittingOrder() ||
      !this.session.isClient()
    ) {
      return;
    }

    this.fulfilMode.set(mode);

    this.resetCheckoutMessages();

  }


  // ==================== UPDATE POSTCODE ====================

  updatePostcode(value: string): void {

    this.deliveryPostcode.set(value.trim());

    this.postcodeValid.set(false);

    this.postcodeMessage.set('');

    this.resetCheckoutMessages();

  }


  // ==================== CHECK POSTCODE ====================

  checkPostcode(): void {

    const postcode = this.deliveryPostcode().trim();

    this.resetCheckoutMessages();

    // Validation du format tunisien : 4 chiffres

    const valid = /^\d{4}$/.test(postcode);

    if (!valid) {

      this.postcodeValid.set(false);

      this.postcodeMessage.set(
        'Please enter a valid 4-digit postcode.'
      );

      return;

    }

    this.postcodeValid.set(true);

    this.postcodeMessage.set(
      'Postcode format is valid.'
    );

  }


  // ==================== RESET CHECKOUT MESSAGES ====================

  private resetCheckoutMessages(): void {

    this.checkoutError.set('');

    this.checkoutMessage.set('');

  }


  // ==================== CHECKOUT ====================

// ==================== CHECKOUT ====================

proceedToCheckout(): void {

  // 1. Vérifier le rôle et éviter les doubles clics
console.log('CHECKOUT BUTTON CLICKED');

console.log('Role:', this.session.role());

console.log('Client ID:', this.session.userId());

console.log('Basket:', this.basket.items());

console.log('Fulfil mode:', this.fulfilMode());

console.log('Collection date:', this.collectionDate());

console.log('Submitting:', this.submittingOrder());
  if (
    !this.session.isClient() ||
    this.submittingOrder()
  ) {
    return;
  }

  this.resetCheckoutMessages();

  this.orderSuccessMessage.set('');
  this.orderErrorMessage.set('');
  this.createdOrders.set([]);

  const items = this.basket.items();

  // 2. Vérifier le panier

  if (items.length === 0) {

    this.checkoutError.set(
      'Your basket is empty.'
    );

    return;
  }

  // 3. Vérifier les produits et les quantités

  const invalidItem = items.find(item =>

    item.offre.idOffre == null ||

    item.offre.agriculteurId == null ||

    !Number.isInteger(item.quantity) ||

    item.quantity <= 0 ||

    item.quantity > item.offre.quantiteDispo

  );

if (invalidItem) {

  console.error('INVALID BASKET ITEM:', {

    product: invalidItem.offre.nomProduit,

    offreId: invalidItem.offre.idOffre,

    agriculteurId: invalidItem.offre.agriculteurId,

    requestedQuantity: invalidItem.quantity,

    availableStock: invalidItem.offre.quantiteDispo

  });

  this.checkoutError.set(
    `Invalid product or quantity for ${invalidItem.offre.nomProduit}.`
  );

  return;
}

  let adresseLivraison = '';

  // 4. Mode Collect

  if (this.fulfilMode() === 'collect') {

   if (!this.collectionDate()) {

  Swal.fire({
    icon: 'warning',
    title: 'Collection date required',
    text: 'Please select a collection day before submitting your order.',
    confirmButtonColor: '#285943'
  });

  return;
}

    const validDate = this.collectionDays.some(
      day => day.value === this.collectionDate()
    );

    if (!validDate) {

      this.checkoutError.set(
        'Please select an available collection day.'
      );

      return;
    }

    adresseLivraison =
      `COLLECT - Collection date: ${this.collectionDate()}`;

  }



// 5. Mode Deliver

else {

  const address = this.deliveryAddress().trim();

  const postcode = this.deliveryPostcode().trim();

  if (!address) {

    this.checkoutError.set(
      'Please enter your delivery address.'
    );

    console.warn('Missing delivery address');

    return;
  }

  if (!/^\d{4}$/.test(postcode)) {

    this.checkoutError.set(
      'Please enter a valid 4-digit postcode.'
    );

    console.warn('Invalid delivery postcode:', postcode);

    return;
  }

  this.postcodeValid.set(true);

  this.postcodeMessage.set(
    'Valid delivery postcode.'
  );

  adresseLivraison = `DELIVER - ${address}, ${postcode}`;

}

  // 6. Regrouper les produits par agriculteur

  const groupedOrders =
    new Map<number, LigneCommandeRequest[]>();

  for (const item of items) {

    const agriculteurId =
      item.offre.agriculteurId!;

    const ligne: LigneCommandeRequest = {

      offreId: item.offre.idOffre!,

      qte: item.quantity

    };

    if (!groupedOrders.has(agriculteurId)) {

      groupedOrders.set(agriculteurId, []);

    }

    groupedOrders.get(agriculteurId)!.push(ligne);

  }

  // 7. Préparer les requêtes

  const clientId = this.session.userId();

  const requests = Array.from(
    groupedOrders.entries()
  ).map(([agriculteurId, lignesCommandes]) => {

    const commande: CommandeRequest = {

      clientId,

      adresseLivraison,

      lignesCommandes

    };

    return {
      agriculteurId,
      commande
    };

  });

  console.log('Orders to submit:', requests);

  // 8. Activer le chargement

  this.submittingOrder.set(true);

  // 9. Envoyer les commandes au backend

  from(requests).pipe(

    concatMap(request =>

      this.commandeService
        .passerCommande(request.commande)
        .pipe(

          map(response => ({

            success: true as const,

            response,

            agriculteurId: request.agriculteurId,

            offreIds:
              request.commande.lignesCommandes.map(
                ligne => ligne.offreId
              )

          })),

          catchError(error => {

            console.error(
              'Order creation failed:',
              error
            );

            return of({

              success: false as const,

              agriculteurId:
                request.agriculteurId,

              message:
                error.error?.message ||
                error.error?.detail ||
                'Unable to create order.'

            });

          })

        )

    ),

    toArray(),

    finalize(() => {

      this.submittingOrder.set(false);

    })

  ).subscribe(results => {

    const successfulOrders:
      CommandeResponse[] = [];

    const orderedOffreIds: number[] = [];

    const errors: string[] = [];

    // 10. Traiter les réponses

    for (const result of results) {

      if (result.success) {

        successfulOrders.push(
          result.response
        );

        orderedOffreIds.push(
          ...result.offreIds
        );

      } else {

        errors.push(
          `Farmer #${result.agriculteurId}: ${
            result.message
          }`
        );

      }

    }

    // 11. Supprimer les produits commandés

    if (orderedOffreIds.length > 0) {

      this.basket.removeOrderedItems(
        orderedOffreIds
      );

    }

    this.createdOrders.set(successfulOrders);

    // 12. Afficher le succès

   // 12. Afficher le succès

if (successfulOrders.length > 0) {

  this.orderSuccessMessage.set(
    `${successfulOrders.length} order request(s) ` +
    'successfully submitted. Please wait for ' +
    'farmer confirmation before making payment.'
  );

  console.log(
    'Created orders:',
    successfulOrders
  );

  // Actualiser les stocks

  this.loadOffres();

  // Afficher une alerte de confirmation

  Swal.fire({

    icon: errors.length > 0 ? 'warning' : 'success',

    title: errors.length > 0
      ? 'Orders partially submitted'
      : 'Order successfully submitted!',

    html: `
      <p>
        ${successfulOrders.length} order request(s)
        successfully sent to the farmer(s).
      </p>

      <div style="
        background: #f3f7f2;
        border-radius: 12px;
        padding: 18px;
        margin: 18px 0;
      ">

        <strong style="color: #285943;">
          Awaiting farmer confirmation
        </strong>

        <p style="margin-top: 10px;">
          Please wait for the farmer to accept
          your order.
        </p>

        <p>
          You will receive a notification
          once the farmer responds.
        </p>

      </div>

      <small>
        No payment is required at this stage.
      </small>

      ${errors.length > 0
        ? '<p>Some orders failed. Their products remain in your basket.</p>'
        : ''}
    `,

    confirmButtonText: 'Continue shopping',

    confirmButtonColor: '#285943',

    allowOutsideClick: false,

    allowEscapeKey: false

  });

}

    // 13. Afficher les erreurs éventuelles

    if (errors.length > 0) {

      this.orderErrorMessage.set(
        errors.join(' | ')
      );

    }

    // 14. Actualiser les notifications

    this.startNotificationPolling();

  });

}


  // ==================== DESTROY ====================

 ngOnDestroy(): void {

  this.offresSubscription?.unsubscribe();

  this.notificationSubscription?.unsubscribe();

  clearTimeout(this.basketMessageTimer);
  this.releaseImagePreview();
  this.stockSubscription?.unsubscribe();
}

  // ==================== PUBLIC POSTCODE CHECK ====================

publicPostcode = signal('');

publicPostcodeValid = signal(false);

publicPostcodeMessage = signal('');

updatePublicPostcode(value: string): void {

  this.publicPostcode.set(value.trim());

  this.publicPostcodeValid.set(false);

  this.publicPostcodeMessage.set('');

}

checkPublicPostcode(): void {

  const valid = /^\d{4}$/.test(
    this.publicPostcode()
  );

  this.publicPostcodeValid.set(valid);

  this.publicPostcodeMessage.set(
    valid
      ? 'Postcode format is valid.'
      : 'Please enter a valid 4-digit postcode.'
  );

}

private canManageProduct(
  offre: OffreProduit
): boolean {

  return (

    this.session.isAgriculteur() &&

    offre.idOffre != null &&

    offre.agriculteurId === this.session.userId()

  );

}

// ==================== LOAD EXPLOITATION STOCK ====================

loadProductLots(): void {

  this.stockSubscription?.unsubscribe();

  this.availableLots.set([]);

  this.stockError.set('');

  this.loadingLots.set(false);

  if (!this.session.isAgriculteur()) {

    return;

  }

  const isEdit = this.productMode() === 'edit';

  const lotId = this.selectedProduct()?.lotId;

  // Anciens produits sans lot associé.

  if (isEdit && lotId == null) {

    return;

  }

  this.loadingLots.set(true);

  // Lors d'une modification, on récupère
  // directement le lot déjà associé au produit.

  const request$: Observable<LotResponse[]> =

    isEdit && lotId != null

      ? this.stockService.getLotById(lotId).pipe(

          map(lot => [lot])

        )

      : this.stockService.getAvailableLots();

  this.stockSubscription = request$.subscribe({

    next: lots => {

      this.availableLots.set(lots);

      this.loadingLots.set(false);

    },

    error: error => {

      this.loadingLots.set(false);

      this.stockError.set(

        error.status === 503

          ? 'The farm stock service is temporarily unavailable.'

          : 'Unable to retrieve your agricultural stock.'

      );

      console.error(
        'Stock retrieval failed:',
        error
      );

    }

  });

}


// ==================== QUALITY MAPPING ====================

mapLotQuality(
  quality: LotResponse['qualite']
): string {

  switch (quality) {

    case 'EXCELLENTE':
      return 'PREMIUM';

    case 'BONNE':
      return 'STANDARD';

    case 'MOYENNE':
      return 'SECONDE_QUALITE';

  }

}


// ==================== SELECT AGRICULTURAL LOT ====================

selectProductLot(value: string): void {

  if (
    this.productMode() !== 'add' ||
    this.savingProduct()
  ) {

    return;

  }

  const lot = this.availableLots().find(

    item => item.id === Number(value)

  );

  this.productError.set('');

  if (!lot || lot.expire || lot.quantiteDisponible <= 0) {

    this.productForm.update(form => ({

      ...form,

      lotId: null,

      nomProduit: '',

      quantiteDispo: 0,

      qualite: 'STANDARD',

      unite: 'kg'

    }));

    return;

  }

  this.productForm.update(form => ({

    ...form,

    lotId: lot.id,

    nomProduit: lot.produit,

    quantiteDispo: 0,

    unite: 'kg',

    qualite: this.mapLotQuality(lot.qualite),

    categorie: 'VEG_FRUIT'

  }));

}


openAddProduct(): void {

  if (

    !this.session.isAgriculteur() ||

    this.savingProduct()

  ) {

    return;

  }

  this.productMode.set('add');

  this.selectedProduct.set(null);

  this.productError.set('');

  this.productForm.set({

    lotId: null,

    nomProduit: '',

    description: '',

    prixUnitaire: 0,

    unite: 'kg',

    quantiteDispo: 0,

    qualite: 'STANDARD',

    categorie: 'VEG_FRUIT',

    imageUrl: '',

    agriculteurId: this.session.userId()

  });

  this.resetProductImage();

  this.productModalOpen.set(true);

  // Communication synchrone via FarmShopService.

  this.loadProductLots();

}
openEditProduct(offre: OffreProduit): void {

  if (

    !this.canManageProduct(offre) ||

    this.savingProduct()

  ) {

    return;

  }

  this.productMode.set('edit');

  this.selectedProduct.set(offre);

  this.productError.set('');

  this.productForm.set({

    lotId: offre.lotId ?? null,

    nomProduit: offre.nomProduit,

    description: offre.description,

    prixUnitaire: offre.prixUnitaire,

    unite: offre.unite,

    quantiteDispo: offre.quantiteDispo,

    qualite: offre.qualite,

    categorie: offre.categorie,

    imageUrl: offre.imageUrl,

    agriculteurId: this.session.userId()

  });

  this.resetProductImage(offre.imageUrl);

  this.productModalOpen.set(true);

  this.loadProductLots();

}

updateProductField<K extends keyof OffreProduitRequest>(
  field: K,
  value: OffreProduitRequest[K]
): void {

  this.productForm.update(form => ({

    ...form,

    [field]: value

  }));

  this.productError.set('');

}

closeProductModal(): void {

  if (

    this.savingProduct() ||

    this.imageUploading()

  ) {

    return;

  }

  this.stockSubscription?.unsubscribe();

  this.availableLots.set([]);

  this.loadingLots.set(false);

  this.stockError.set('');

  this.productModalOpen.set(false);

  this.selectedProduct.set(null);

  this.productError.set('');

  this.resetProductImage();

}

async saveProduct(): Promise<void> {

  if (

    !this.session.isAgriculteur() ||

    this.savingProduct() ||

    this.imageUploading()

  ) {
    return;
  }

  const form = this.productForm();
  // ==================== STOCK VALIDATION ====================

if (this.productLotRequired()) {

  if (this.loadingLots()) {

    this.productError.set(
      'Please wait while your stock is being loaded.'
    );

    return;

  }

  const lot = this.selectedLot();

  if (!form.lotId || !lot) {

    this.productError.set(
      'Please select a valid agricultural lot.'
    );

    return;

  }

  if (lot.expire) {

    this.productError.set(
      'This agricultural lot has expired.'
    );

    return;

  }

  if (form.quantiteDispo > lot.quantiteDisponible) {

    this.productError.set(

      `Only ${lot.quantiteDisponible} kg are available in this lot.`

    );

    return;

  }

  if (
    this.productMode() === 'add' &&
    form.quantiteDispo <= 0
  ) {

    this.productError.set(
      'The quantity to sell must be greater than zero.'
    );

    return;

  }

}

  // ==================== VALIDATION ====================

  if (!form.nomProduit.trim()) {

    this.productError.set(
      'Please enter the product name.'
    );

    return;
  }

  if (!form.description.trim()) {

    this.productError.set(
      'Please enter a product description.'
    );

    return;
  }

  if (

    !Number.isFinite(form.prixUnitaire) ||

    form.prixUnitaire <= 0

  ) {

    this.productError.set(
      'The unit price must be greater than zero.'
    );

    return;
  }

  if (

    !Number.isFinite(form.quantiteDispo) ||

    form.quantiteDispo < 0

  ) {

    this.productError.set(
      'Please enter a valid available quantity.'
    );

    return;
  }

  if (

    !form.categorie ||

    !form.qualite.trim() ||

    !form.unite

  ) {

    this.productError.set(
      'Please complete all required fields.'
    );

    return;
  }

  const imageFile = this.selectedImageFile();

  if (!imageFile && !form.imageUrl.trim()) {

    this.productError.set(
      'Please select a product image.'
    );

    return;
  }

  const isEdit = this.productMode() === 'edit';

  const product = this.selectedProduct();

  if (

    isEdit &&

    (!product || !this.canManageProduct(product))

  ) {
    return;
  }

  const agriculteurId = this.session.userId();

  this.savingProduct.set(true);

  this.productError.set('');

  this.imageError.set('');

  try {

    let imageUrl = form.imageUrl;

    // ==================== UPLOAD IMAGE ====================

    if (imageFile) {

      this.imageUploading.set(true);

      const uploadResponse = await firstValueFrom(

        this.offreService.uploadProductImage(
          imageFile
        )

      );

      imageUrl = uploadResponse.imageUrl;

      this.imageUploading.set(false);

      // Conserver le chemin si l'enregistrement
      // du produit échoue et doit être réessayé

      this.productForm.update(current => ({

        ...current,

        imageUrl

      }));

      this.selectedImageFile.set(null);

      this.releaseImagePreview();

      this.productImagePreview.set(
        this.backendUrl + imageUrl
      );

    }

    // ==================== PRODUCT REQUEST ====================

    const request: OffreProduitRequest = {

      ...form,

      nomProduit: form.nomProduit.trim(),

      description: form.description.trim(),

      qualite: form.qualite.trim(),

      imageUrl: imageUrl,

      agriculteurId: agriculteurId

    };

    // ==================== SAVE PRODUCT ====================

    if (isEdit && product) {

      await firstValueFrom(

        this.offreService.modifierOffre(

          product.idOffre!,

          request

        )

      );

    } else {

      await firstValueFrom(

        this.offreService.publierOffre(request)

      );

    }

    // ==================== SUCCESS ====================

    this.productModalOpen.set(false);

    this.selectedProduct.set(null);

    this.resetProductImage();

    this.loadOffres();

    await Swal.fire({

      icon: 'success',

      title: isEdit

        ? 'Product updated!'

        : 'Product published!',

      text: isEdit

        ? 'Your product has been updated successfully.'

        : 'Your new product has been published successfully.',

      confirmButtonColor: '#285943'

    });

  } catch (error: any) {

    console.error(
      'Product operation failed:',
      error
    );

    const message =

      error.error?.message ||

      error.error?.detail ||

      'Unable to save the product. Please try again.';

    if (this.imageUploading()) {

      this.imageError.set(message);

    } else {

      this.productError.set(message);

    }

  } finally {

    this.imageUploading.set(false);

    this.savingProduct.set(false);

  }

}

async deleteProduct(offre: OffreProduit): Promise<void> {

  if (
    !this.canManageProduct(offre) ||
    this.savingProduct()
  ) {
    return;
  }

  this.savingProduct.set(true);

  try {

    const result = await Swal.fire({

      icon: 'warning',

      title: 'Delete product?',

      text: `Are you sure you want to delete ${offre.nomProduit}?`,

      showCancelButton: true,

      confirmButtonText: 'Yes, delete',

      cancelButtonText: 'Cancel',

      confirmButtonColor: '#b83c3c',

      cancelButtonColor: '#788078',

      reverseButtons: true

    });

    if (!result.isConfirmed) {
      return;
    }

    await firstValueFrom(

      this.offreService.supprimerOffre(

        offre.idOffre!,

        this.session.userId()

      )

    );

    this.loadOffres();

    await Swal.fire({

      icon: 'success',

      title: 'Product deleted!',

      text: 'The product has been removed successfully.',

      confirmButtonColor: '#285943'

    });

  } catch (error: any) {

    await Swal.fire({

      icon: 'error',

      title: 'Unable to delete product',

      text: error.error?.message ||

        'This product may be associated with an existing order. Try deactivating it instead.',

      confirmButtonColor: '#285943'

    });

  } finally {

    this.savingProduct.set(false);

  }

}

async updateProductStock(offre: OffreProduit): Promise<void> {

  if (
    !this.canManageProduct(offre) ||
    this.savingProduct()
  ) {
    return;
  }

  this.savingProduct.set(true);

  try {
    let maximumStock: number | null = null;

if (offre.lotId != null) {

  const lot = await firstValueFrom(

    this.stockService.getLotById(offre.lotId)

  );

  if (lot.expire) {

    await Swal.fire({

      icon: 'warning',

      title: 'Expired agricultural lot',

      text: 'This lot can no longer be used for sale.',

      confirmButtonColor: '#285943'

    });

    return;

  }

  maximumStock = lot.quantiteDisponible;

}

    const result = await Swal.fire({

      title: 'Update stock',

      text: offre.nomProduit,

      input: 'number',

      inputLabel: maximumStock === null

  ? `Available quantity (${offre.unite})`

  : `Available quantity (maximum ${maximumStock} kg)`,

      inputValue: offre.quantiteDispo,

      inputAttributes: {

        min: '0',

        step: 'any'

      },

      showCancelButton: true,

      confirmButtonText: 'Save stock',

      confirmButtonColor: '#285943',

      inputValidator: value => {

        if (
          value.trim() === '' ||
          !Number.isFinite(Number(value)) ||
          Number(value) < 0
        ) {

          return 'Please enter a valid quantity.';

        }

        if (

          maximumStock !== null &&

          Number(value) > maximumStock

        ) {

          return `Only ${maximumStock} kg are available.`;

        }

        return undefined;

      }

    });

    if (!result.isConfirmed) {
      return;
    }

    await firstValueFrom(

      this.offreService.modifierStock(

        offre.idOffre!,

        this.session.userId(),

        Number(result.value)

      )

    );

    this.loadOffres();

    await Swal.fire({

      icon: 'success',

      title: 'Stock updated!',

      confirmButtonColor: '#285943'

    });

  } catch (error: any) {

    await Swal.fire({

      icon: 'error',

      title: 'Unable to update stock',

      text: error.error?.message ||
        'Please try again.',

      confirmButtonColor: '#285943'

    });

  } finally {

    this.savingProduct.set(false);

  }

}

async toggleProductStatus(offre: OffreProduit): Promise<void> {

  if (
    !this.canManageProduct(offre) ||
    this.savingProduct()
  ) {
    return;
  }

  const activate = offre.statut === 'INACTIVE';

  this.savingProduct.set(true);

  try {

    const result = await Swal.fire({

      icon: 'question',

      title: activate
        ? 'Activate product?'
        : 'Deactivate product?',

      text: activate
        ? 'Make this product available to customers again.'
        : 'This product will no longer be visible to customers.',

      showCancelButton: true,

      confirmButtonText: activate
        ? 'Activate'
        : 'Deactivate',

      confirmButtonColor: '#285943',

      cancelButtonColor: '#788078'

    });

    if (!result.isConfirmed) {
      return;
    }

    const operation$ = activate

      ? this.offreService.activerOffre(

          offre.idOffre!,

          this.session.userId()

        )

      : this.offreService.desactiverOffre(

          offre.idOffre!,

          this.session.userId()

        );

    await firstValueFrom(operation$);

    this.loadOffres();

    await Swal.fire({

      icon: 'success',

      title: activate
        ? 'Product activated!'
        : 'Product deactivated!',

      confirmButtonColor: '#285943'

    });

  } catch (error: any) {

    await Swal.fire({

      icon: 'error',

      title: 'Unable to update product status',

      text: error.error?.message ||
        'Please try again.',

      confirmButtonColor: '#285943'

    });

  } finally {

    this.savingProduct.set(false);

  }

}

getProductStatusLabel(statut?: string): string {

  switch (statut) {

    case 'ACTIVE':
      return 'Active';

    case 'INACTIVE':
      return 'Inactive';

    case 'RUPTURE_STOCK':
      return 'Out of stock';

    case 'EXPIREE':
      return 'Expired';

    default:
      return 'Unknown';

  }

}

onProductImageSelected(event: Event): void {

  if (
    this.savingProduct() ||
    this.imageUploading()
  ) {
    return;
  }

  const input = event.target as HTMLInputElement;

  const file = input.files?.[0];

  if (!file) {
    return;
  }

  this.imageError.set('');

  const allowedTypes = [

    'image/jpeg',

    'image/png',

    'image/webp'

  ];

  if (!allowedTypes.includes(file.type)) {

    this.imageError.set(
      'Only JPG, PNG and WebP images are allowed.'
    );

    input.value = '';

    return;
  }

  if (file.size > 5 * 1024 * 1024) {

    this.imageError.set(
      'Image size must not exceed 5 MB.'
    );

    input.value = '';

    return;
  }

  this.releaseImagePreview();

  this.selectedImageFile.set(file);

  this.productImagePreview.set(
    URL.createObjectURL(file)
  );

  this.productError.set('');

}

private releaseImagePreview(): void {

  const preview = this.productImagePreview();

  if (preview.startsWith('blob:')) {

    URL.revokeObjectURL(preview);

  }

  this.productImagePreview.set('');

}

private resetProductImage(
  existingImageUrl: string = ''
): void {

  this.releaseImagePreview();

  this.selectedImageFile.set(null);

  this.imageError.set('');

  this.imageUploading.set(false);

  if (existingImageUrl) {

    this.productImagePreview.set(

      this.backendUrl + existingImageUrl

    );

  }

}

cancelImageSelection(): void {

  if (this.savingProduct()) {
    return;
  }

  this.resetProductImage(
    this.productForm().imageUrl
  );

}


}
