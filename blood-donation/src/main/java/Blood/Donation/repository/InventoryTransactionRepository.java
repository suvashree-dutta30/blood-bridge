package Blood.Donation.repository;

import Blood.Donation.entity.InventoryTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {
    Page<InventoryTransaction> findByBloodBankId(Long bloodBankId, Pageable pageable);

    Page<InventoryTransaction> findByInventoryItemId(Long inventoryItemId, Pageable pageable);
}
