import { Injectable, signal, computed } from '@angular/core';
import { BasketItem } from '../models/basket-item';
import { OffreProduit } from '../models/offre-produit';

@Injectable({
  providedIn: 'root'
})
export class BasketService {

  private readonly STORAGE_KEY = 'agrilink-basket';

  private readonly basketItems = signal<BasketItem[]>(
    this.loadBasket()
  );

  readonly items = this.basketItems.asReadonly();

  // Nombre total de produits
  readonly count = computed(() =>
    this.items().reduce(
      (total, item) => total + item.quantity, 0
    )
  );

  // Montant total du panier
  readonly total = computed(() =>
    this.items().reduce(
      (total, item) =>
        total + item.offre.prixUnitaire * item.quantity,
      0
    )
  );

  // Ajouter un produit
  add(offre: OffreProduit): boolean {

    if (offre.idOffre == null || offre.quantiteDispo < 1) {
      return false;
    }

    const existing = this.items().find(
      item => item.offre.idOffre === offre.idOffre
    );

    if (existing) {

      if (existing.quantity + 1 > offre.quantiteDispo) {
        return false;
      }

      this.basketItems.update(items =>
        items.map(item =>
          item.offre.idOffre === offre.idOffre
            ? {
                offre,
                quantity: item.quantity + 1
              }
            : item
        )
      );

    } else {

      this.basketItems.update(items => [
        ...items,
        {
          offre,
          quantity: 1
        }
      ]);

    }

    this.saveBasket();

    return true;
  }

  // Augmenter la quantité
  increase(id: number): void {

    const item = this.items().find(
      item => item.offre.idOffre === id
    );

    if (item) {
      this.add(item.offre);
    }
  }

  // Diminuer la quantité
  decrease(id: number): void {

    this.basketItems.update(items =>
      items
        .map(item =>
          item.offre.idOffre === id
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter(item => item.quantity > 0)
    );

    this.saveBasket();
  }

  // Supprimer un produit
  remove(id: number): void {

    this.basketItems.update(items =>
      items.filter(
        item => item.offre.idOffre !== id
      )
    );

    this.saveBasket();
  }

  // Vider le panier
  clear(): void {

    this.basketItems.set([]);

    this.saveBasket();
  }

  // Quantité d'un produit dans le panier
  getQuantity(id: number): number {

    return this.items().find(
      item => item.offre.idOffre === id
    )?.quantity ?? 0;
  }

  // Sauvegarder le panier
  private saveBasket(): void {

    localStorage.setItem(
      this.STORAGE_KEY,
      JSON.stringify(this.items())
    );
  }

  // Récupérer le panier sauvegardé
  private loadBasket(): BasketItem[] {

    try {

      const saved = localStorage.getItem(
        this.STORAGE_KEY
      );

      return saved ? JSON.parse(saved) : [];

    } catch {

      return [];

    }
  }

  removeOrderedItems(offreIds: number[]): void {

  this.basketItems.update(items =>
    items.filter(
      item => !offreIds.includes(item.offre.idOffre!)
    )
  );

  this.saveBasket();
}

}