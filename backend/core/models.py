from django.db import models


class RestaurantSettings(models.Model):
    name = models.CharField(max_length=120, default="Mama Esi's Kitchen")
    phone = models.CharField(max_length=20, blank=True)
    whatsapp_number = models.CharField(max_length=20, blank=True)
    delivery_fee_pesewas = models.PositiveIntegerField(default=0)
    is_open = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Restaurant settings"
        verbose_name_plural = "Restaurant settings"

    def __str__(self):
        return self.name
