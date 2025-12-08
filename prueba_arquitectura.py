# MIVNA TEST
class PaymentService:
    def process_payment(self, amount):
        if amount > 1000:
            print("High value transaction")
            return True
        return False
