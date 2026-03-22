package secrets

import (
	"context"
	"testing"
)

func TestInMemoryStoreSetGetDelete(t *testing.T) {
	store := NewInMemoryStore()
	ctx := context.Background()

	if err := store.Set(ctx, "ref-1", "super-secret"); err != nil {
		t.Fatalf("set failed: %v", err)
	}

	value, err := store.Get(ctx, "ref-1")
	if err != nil {
		t.Fatalf("get failed: %v", err)
	}
	if value != "super-secret" {
		t.Fatalf("expected stored value, got %q", value)
	}

	if err := store.Delete(ctx, "ref-1"); err != nil {
		t.Fatalf("delete failed: %v", err)
	}
	if _, err := store.Get(ctx, "ref-1"); err == nil {
		t.Fatal("expected get after delete to fail")
	}
}
