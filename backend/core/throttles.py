from rest_framework.throttling import AnonRateThrottle


class OrderCreateThrottle(AnonRateThrottle):
    scope = "order_create"
