import {
  Component,
  OnInit,
  DestroyRef,
  inject,
  signal,
  computed
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  Router,
  RouterLink,
  ActivatedRoute
} from '@angular/router';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import { finalize } from 'rxjs';

import {
  CommandeResponse
} from '../../models/commande';

import {
  StatutCommande
} from '../../enumeration/statut-commande';

import {
  CommandeService
} from '../../services/commande.service';

import {
  SessionService
} from '../../services/session.service';

import Swal from 'sweetalert2';

@Component({
  selector: 'app-orders-page',
  standalone: true,

  imports: [
    CommonModule,
    RouterLink
  ],

  templateUrl: './orders.page.html',

  styleUrls: ['./orders.page.css']
})

export class OrdersPageComponent implements OnInit {

  // ==================== SERVICES ====================

  readonly session = inject(SessionService);

  private readonly commandeService =
    inject(CommandeService);

  private readonly router =
    inject(Router);

  private readonly route =
    inject(ActivatedRoute);

  private readonly destroyRef =
    inject(DestroyRef);

  // ==================== CONFIGURATION ====================

  readonly StatutCommande = StatutCommande;

  readonly backendUrl = 'http://localhost:8084';

  readonly statuses = Object.values(StatutCommande);

  // ==================== SIGNALS ====================

  readonly orders = signal<CommandeResponse[]>([]);

  readonly loading = signal(true);

  readonly errorMessage = signal('');

  readonly searchTerm = signal('');

  readonly selectedStatus = signal('all');

  readonly processingOrderId =
    signal<number | null>(null);

  // ==================== PAGE TITLE ====================

  readonly pageTitle = computed(() =>

    this.session.isClient()
      ? 'My Orders'
      : 'Manage Orders'

  );

  readonly pageDescription = computed(() =>

    this.session.isClient()

      ? 'Track your orders, from the farm to your doorstep.'

      : 'Manage customer requests and prepare your orders.'

  );

  // ==================== STATISTICS ====================

  readonly totalOrders = computed(() =>

    this.orders().length

  );

  readonly pendingOrders = computed(() =>

    this.orders().filter(

      order =>
        order.statut === StatutCommande.EN_ATTENTE

    ).length

  );

  readonly awaitingPaymentOrders = computed(() =>

    this.orders().filter(

      order =>
        order.statut === StatutCommande.ACCEPTEE

    ).length

  );

  readonly completedOrders = computed(() =>

    this.orders().filter(

      order =>
        order.statut === StatutCommande.LIVREE

    ).length

  );

  // ==================== FILTERED ORDERS ====================

  readonly filteredOrders = computed(() => {

    const search =
      this.searchTerm().trim().toLowerCase();

    const status = this.selectedStatus();

    return [...this.orders()]

      .filter(order => {

        const matchesStatus =

          status === 'all' ||

          order.statut === status;

        const searchableText = [

          `#${order.id}`,

          order.nomClient,

          order.prenomClient,

          order.nomAgriculteur,

          order.prenomAgriculteur,

          order.adresseLivraison,

          ...order.lignesCommandes.map(
            ligne => ligne.nomProduit
          )

        ].join(' ').toLowerCase();

        const matchesSearch =

          !search ||

          searchableText.includes(search);

        return matchesStatus && matchesSearch;

      })

      .sort((a, b) =>

        new Date(b.dateCommande).getTime() -

        new Date(a.dateCommande).getTime()

      );

  });

  // ==================== INITIALISATION ====================

  ngOnInit(): void {

    const expectedPath = this.session.isClient()

      ? 'my-orders'

      : 'manage-orders';

    if (

      this.route.snapshot.routeConfig?.path !==
      expectedPath

    ) {

      void this.router.navigate(
        ['/' + expectedPath],
        { replaceUrl: true }
      );

      return;

    }

    this.loadOrders();

  }

  // ==================== LOAD ORDERS ====================

  loadOrders(): void {

    if (this.processingOrderId() !== null) {
      return;
    }

    this.loading.set(true);

    this.errorMessage.set('');

    const userId = this.session.userId();

    const isClient = this.session.isClient();

    const request$ = isClient

      ? this.commandeService
          .getCommandesByClient(userId)

      : this.commandeService
          .getCommandesByAgriculteur(userId);

    request$

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => this.loading.set(false))

      )

      .subscribe({

        next: orders => {

          const authorizedOrders = orders.filter(

            order => isClient

              ? order.clientId === userId

              : order.agriculteurId === userId

          );

          this.orders.set(authorizedOrders);

        },

        error: error => {

          console.error(
            'Unable to load orders:',
            error
          );

          this.errorMessage.set(

            'Unable to load orders. Please try again.'

          );

        }

      });

  }

  // ==================== FILTERS ====================

  updateSearch(value: string): void {

    this.searchTerm.set(value);

  }

  updateStatus(value: string): void {

    this.selectedStatus.set(value);

  }

  resetFilters(): void {

    this.searchTerm.set('');

    this.selectedStatus.set('all');

  }

  // ==================== DELIVERY MODE ====================

  isCollection(order: CommandeResponse): boolean {

    return (

      order.adresseLivraison ?? ''

    ).toUpperCase().startsWith('COLLECT');

  }

  getFulfilmentDetails(
    order: CommandeResponse
  ): string {

    return (order.adresseLivraison ?? '')

      .replace(/^COLLECT\s*-\s*/i, '')

      .replace(/^DELIVER\s*-\s*/i, '');

  }

  // ==================== STATUS LABELS ====================

  getStatusLabel(

    status: StatutCommande,

    order?: CommandeResponse

  ): string {

    switch (status) {

      case StatutCommande.EN_ATTENTE:

        return 'Pending confirmation';

      case StatutCommande.ACCEPTEE:

        return 'Awaiting payment';

      case StatutCommande.REFUSEE:

        return 'Rejected';

      case StatutCommande.CONFIRMEE:

        return 'Paid and confirmed';

      case StatutCommande.EN_PREPARATION:

        return 'Preparing order';

      case StatutCommande.EN_LIVRAISON:

        return order && this.isCollection(order)

          ? 'Ready for collection'

          : 'Out for delivery';

      case StatutCommande.LIVREE:

        return order && this.isCollection(order)

          ? 'Collected'

          : 'Delivered';

      case StatutCommande.ANNULEE:

        return 'Cancelled';

      default:

        return status;

    }

  }

  // ==================== STATUS MESSAGES ====================

  getStatusMessage(
    order: CommandeResponse
  ): string {

    switch (order.statut) {

      case StatutCommande.EN_ATTENTE:

        return this.session.isClient()

          ? 'Waiting for the farmer to confirm your order.'

          : 'This order requires your confirmation.';

      case StatutCommande.ACCEPTEE:

        return this.session.isClient()

          ? 'Your order has been accepted. You can now pay.'

          : 'Waiting for the customer to complete payment.';

      case StatutCommande.CONFIRMEE:

        return 'Payment completed successfully.';

      case StatutCommande.REFUSEE:

        return 'This order has been rejected.';

      case StatutCommande.EN_PREPARATION:

        return 'The products are being prepared.';

      case StatutCommande.EN_LIVRAISON:

        return this.isCollection(order)

          ? 'The order is ready to be collected.'

          : 'The order is on its way.';

      case StatutCommande.LIVREE:

        return 'This order has been completed.';

      case StatutCommande.ANNULEE:

        return 'This order has been cancelled.';

      default:

        return '';

    }

  }

  // ==================== PRODUCT IMAGE ====================

  getImageUrl(imageUrl: string): string {

    if (!imageUrl) {
      return '';
    }

    if (/^https?:\/\//i.test(imageUrl)) {
      return imageUrl;
    }

    return this.backendUrl +

      (imageUrl.startsWith('/') ? '' : '/') +

      imageUrl;

  }

  // ==================== FARMER PROGRESSION ====================

  getNextStatus(

    order: CommandeResponse

  ): StatutCommande | null {

    switch (order.statut) {

      case StatutCommande.CONFIRMEE:

        return StatutCommande.EN_PREPARATION;

      case StatutCommande.EN_PREPARATION:

        return StatutCommande.EN_LIVRAISON;

      case StatutCommande.EN_LIVRAISON:

        return StatutCommande.LIVREE;

      default:

        return null;

    }

  }

  getNextActionLabel(
    order: CommandeResponse
  ): string {

    switch (order.statut) {

      case StatutCommande.CONFIRMEE:

        return 'Start preparation';

      case StatutCommande.EN_PREPARATION:

        return this.isCollection(order)

          ? 'Ready for collection'

          : 'Dispatch order';

      case StatutCommande.EN_LIVRAISON:

        return this.isCollection(order)

          ? 'Mark as collected'

          : 'Mark as delivered';

      default:

        return '';

    }

  }

  async advanceOrder(
    order: CommandeResponse
  ): Promise<void> {

    if (

      !this.session.isAgriculteur() ||

      order.agriculteurId !== this.session.userId() ||

      this.processingOrderId() !== null ||

      this.loading()

    ) {
      return;
    }

    const nextStatus = this.getNextStatus(order);

    if (!nextStatus) {
      return;
    }

    this.processingOrderId.set(order.id);

    const result = await Swal.fire({

      title: this.getNextActionLabel(order) + '?',

      text: `Update order #${order.id}.`,

      icon: 'question',

      showCancelButton: true,

      confirmButtonText: 'Confirm',

      cancelButtonText: 'Cancel',

      confirmButtonColor: '#285943'

    });

    if (!result.isConfirmed) {

      this.processingOrderId.set(null);

      return;

    }

    this.commandeService

      .modifierStatut(order.id, nextStatus)

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() =>

          this.processingOrderId.set(null)

        )

      )

      .subscribe({

        next: updatedOrder => {

          this.orders.update(orders =>

            orders.map(item =>

              item.id === updatedOrder.id

                ? updatedOrder

                : item

            )

          );

          Swal.fire({

            icon: 'success',

            title: 'Order updated!',

            text: this.getStatusLabel(

              updatedOrder.statut,

              updatedOrder

            ),

            confirmButtonColor: '#285943'

          });

        },

        error: error => {

          Swal.fire({

            icon: 'error',

            title: 'Unable to update order',

            text: error.error?.message ||

              'Please try again.',

            confirmButtonColor: '#285943'

          });

        }

      });

  }

}